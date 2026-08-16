import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CheckoutInput } from '@hardware-pos/validation';
import { calculateTax } from '@hardware-pos/utilities';

@Injectable()
export class SalesService {
  constructor(private prisma: PrismaService) { }

  async createSale(checkoutData: CheckoutInput, cashierId: string) {
    return this.prisma.$transaction(async (tx) => {
      // 1. If customer info entered during billing, save customer to database
      let customerId = checkoutData.customerId;
      const cleanName = checkoutData.customerName ? checkoutData.customerName.trim() : '';
      const cleanMobile = checkoutData.customerMobile ? checkoutData.customerMobile.trim() : '';

      if (!customerId && (cleanName || cleanMobile)) {
        const isDefaultName =
          !cleanName ||
          cleanName.toLowerCase() === 'walk-in cash customer' ||
          cleanName.toLowerCase() === 'walk-in customer';

        if (!isDefaultName || cleanMobile) {
          // Check if customer already exists by mobile or name
          let existing = null;
          if (cleanMobile) {
            existing = await tx.customer.findFirst({
              where: { mobile: cleanMobile },
            });
          }
          if (!existing && !isDefaultName) {
            existing = await tx.customer.findFirst({
              where: { name: cleanName },
            });
          }

          if (existing) {
            customerId = existing.id;
            await tx.customer.update({
              where: { id: existing.id },
              data: {
                name: !isDefaultName ? cleanName : existing.name,
                address: checkoutData.customerAddress?.trim() || existing.address,
                mobile: cleanMobile || existing.mobile,
              },
            });
          } else {
            const newCust = await tx.customer.create({
              data: {
                name: !isDefaultName ? cleanName : 'Walk-in Customer',
                mobile: cleanMobile || `MOB-${Date.now().toString().slice(-6)}`,
                address: checkoutData.customerAddress?.trim() || null,
                customerType: 'INDIVIDUAL',
                creditLimit: 50000,
                openingBalance: 0,
                currentBalance: 0,
              },
            });
            customerId = newCust.id;
          }
        }
      }

      // 2. Generate unique invoice number
      const todayCount = await tx.sale.count();
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const invoiceNumber = `INV-${dateStr}-${(todayCount + 1).toString().padStart(4, '0')}`;

      // 3. Validate stock & calculate tax totals
      let subtotal = 0;
      let taxTotal = 0;
      let cgstTotal = 0;
      let sgstTotal = 0;
      let igstTotal = 0;
      let discountTotal = 0;
      const saleItemsToCreate: any[] = [];

      const defaultLocation = await tx.warehouseLocation.findFirst({
        where: { isDefault: true },
      });
      const locationId = defaultLocation?.id || '';

      for (const item of checkoutData.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          include: { unit: true },
        });

        if (!product || !product.active) {
          throw new BadRequestException(`Product with ID ${item.productId} not found or inactive`);
        }

        if (product.currentStock < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for ${product.name}. Requested: ${item.quantity}, Available: ${product.currentStock}`,
          );
        }

        const taxCalc = calculateTax({
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          discountPercentage: item.discountPercentage,
          gstRate: product.gstRate,
          taxInclusive: true, // Selling prices are inclusive of GST tax
        });

        subtotal += taxCalc.taxableAmount;
        taxTotal += taxCalc.totalTax;
        cgstTotal += taxCalc.cgst;
        sgstTotal += taxCalc.sgst;
        discountTotal += taxCalc.discountAmount;

        saleItemsToCreate.push({
          productId: product.id,
          variantId: item.variantId || null,
          productName: product.name,
          sku: product.sku,
          unitSymbol: product.unit.symbol,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          mrp: product.mrp,
          discountPercentage: item.discountPercentage,
          discountAmount: taxCalc.discountAmount,
          gstRate: product.gstRate,
          hsnSac: product.hsnSac,
          taxableAmount: taxCalc.taxableAmount,
          taxAmount: taxCalc.totalTax,
          totalAmount: taxCalc.grandTotal,
        });

        // Reduce Product Inventory Stock
        await tx.product.update({
          where: { id: product.id },
          data: {
            currentStock: { decrement: item.quantity },
          },
        });

        // Create Stock Movement record
        await tx.stockMovement.create({
          data: {
            productId: product.id,
            variantId: item.variantId || null,
            locationId: locationId,
            quantity: -item.quantity,
            movementType: 'SALE',
            referenceDoc: invoiceNumber,
            userId: cashierId,
            notes: `POS Sale ${invoiceNumber}`,
          },
        });
      }

      const labourCharge = Number(checkoutData.labourCharge || 0);
      const transportationCharge = Number(checkoutData.transportationCharge || 0);
      const itemsSubtotal = saleItemsToCreate.reduce((sum, i) => sum + i.totalAmount, 0);
      const grandTotal = itemsSubtotal + labourCharge + transportationCharge;
      const dueAmount = Math.max(0, grandTotal - checkoutData.paidAmount);

      // 4. Create Sale record with customerMobile, customerAddress, labourCharge, transportationCharge
      const sale = await tx.sale.create({
        data: {
          invoiceNumber,
          customerId: customerId || null,
          customerName: checkoutData.customerName,
          customerMobile: checkoutData.customerMobile || null,
          customerAddress: checkoutData.customerAddress || null,
          subtotal: itemsSubtotal,
          discountTotal,
          taxTotal,
          cgstTotal,
          sgstTotal,
          igstTotal,
          labourCharge,
          transportationCharge,
          grandTotal,
          paidAmount: checkoutData.paidAmount,
          dueAmount: dueAmount > 0 ? dueAmount : 0,
          paymentMethod: checkoutData.paymentMethod,
          status: 'COMPLETED',
          cashierId: cashierId,
          notes: checkoutData.notes || null,
          items: {
            create: saleItemsToCreate,
          },
        },
        include: {
          items: true,
          customer: true,
          cashier: { select: { name: true } },
        },
      });

      // 5. Update Customer Credit Ledger if customer provided
      let previousBalance = 0;
      let closingBalance = 0;

      if (customerId) {
        const customer = await tx.customer.findUnique({
          where: { id: customerId },
        });

        if (customer) {
          previousBalance = customer.currentBalance;
          closingBalance = previousBalance + dueAmount;

          await tx.customer.update({
            where: { id: customer.id },
            data: { currentBalance: closingBalance },
          });

          await tx.customerLedger.create({
            data: {
              customerId: customer.id,
              saleId: sale.id,
              description: `Invoice #${invoiceNumber}`,
              debit: grandTotal,
              credit: checkoutData.paidAmount,
              balance: closingBalance,
              referenceNo: invoiceNumber,
            },
          });
        }
      }

      return {
        success: true,
        message: 'Sale completed successfully',
        sale: {
          ...sale,
          previousBalance,
          closingBalance,
        },
      };
    });
  }

  async findAll(limit: number = 20) {
    const sales = await this.prisma.sale.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        items: true,
        customer: true,
        cashier: {
          select: { id: true, name: true },
        },
      },
    });
    return { success: true, count: sales.length, sales };
  }

  async findOne(id: string) {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: {
        items: true,
        customer: true,
        cashier: {
          select: { id: true, name: true, email: true },
        },
      },
    });
    return { success: true, sale };
  }
}
