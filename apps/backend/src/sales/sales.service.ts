import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CloudSyncService } from '../sync/cloud-sync.service';
import { CheckoutInput } from '@hardware-pos/validation';
import { calculateTax } from '@hardware-pos/utilities';

@Injectable()
export class SalesService {
  constructor(
    private prisma: PrismaService,
    private cloudSyncService: CloudSyncService,
  ) { }

  async createSale(checkoutData: CheckoutInput, cashierId: string) {
    const result: any = await this.prisma.$transaction(async (tx) => {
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

      let defaultLocation = await tx.warehouseLocation.findFirst({
        where: { isDefault: true },
      });
      if (!defaultLocation) {
        defaultLocation = await tx.warehouseLocation.findFirst();
      }
      if (!defaultLocation) {
        defaultLocation = await tx.warehouseLocation.create({
          data: {
            name: 'Main Store Warehouse',
            code: 'MAIN-STORE',
            isDefault: true,
          },
        });
      }
      const locationId = defaultLocation.id;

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

    if (result?.sale?.id) {
      this.cloudSyncService.queueSaleSync(result.sale.id);
    }

    return result;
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

  async updateSale(id: string, checkoutData: CheckoutInput, cashierId: string) {
    return this.prisma.$transaction(async (tx) => {
      const existingSale = await tx.sale.findUnique({
        where: { id },
        include: {
          items: true,
          customer: true,
        },
      });

      if (!existingSale) {
        throw new BadRequestException('Sale invoice not found');
      }

      // Revert previous product stock quantities
      for (const oldItem of existingSale.items) {
        await tx.product.update({
          where: { id: oldItem.productId },
          data: {
            currentStock: { increment: oldItem.quantity },
          },
        });
      }

      // Revert previous stock movements
      await tx.stockMovement.deleteMany({
        where: { referenceDoc: existingSale.invoiceNumber },
      });

      // Revert customer balance and ledger entries if customer exists
      if (existingSale.customerId) {
        const oldDue = Number(existingSale.dueAmount || 0);
        if (oldDue > 0) {
          await tx.customer.update({
            where: { id: existingSale.customerId },
            data: {
              currentBalance: { decrement: oldDue },
            },
          });
        }
        await tx.customerLedger.deleteMany({
          where: { saleId: existingSale.id },
        });
      }

      // Process/link customer info
      let customerId = checkoutData.customerId;
      const cleanName = checkoutData.customerName ? checkoutData.customerName.trim() : '';
      const cleanMobile = checkoutData.customerMobile ? checkoutData.customerMobile.trim() : '';

      if (!customerId && (cleanName || cleanMobile)) {
        const isDefaultName =
          !cleanName ||
          cleanName.toLowerCase() === 'walk-in cash customer' ||
          cleanName.toLowerCase() === 'walk-in customer';

        if (!isDefaultName || cleanMobile) {
          let existing = null;
          if (cleanMobile) {
            existing = await tx.customer.findFirst({ where: { mobile: cleanMobile } });
          }
          if (!existing && !isDefaultName) {
            existing = await tx.customer.findFirst({ where: { name: cleanName } });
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

      // Delete old SaleItems
      await tx.saleItem.deleteMany({
        where: { saleId: existingSale.id },
      });

      // Calculate updated tax & stock
      let subtotal = 0;
      let taxTotal = 0;
      let cgstTotal = 0;
      let sgstTotal = 0;
      let igstTotal = 0;
      let discountTotal = 0;
      const saleItemsToCreate: any[] = [];

      let defaultLocation = await tx.warehouseLocation.findFirst({
        where: { isDefault: true },
      });
      if (!defaultLocation) {
        defaultLocation = await tx.warehouseLocation.findFirst();
      }
      if (!defaultLocation) {
        defaultLocation = await tx.warehouseLocation.create({
          data: {
            name: 'Main Store Warehouse',
            code: 'MAIN-STORE',
            isDefault: true,
          },
        });
      }
      const locationId = defaultLocation.id;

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
          taxInclusive: true,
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

        // Reduce current stock
        await tx.product.update({
          where: { id: product.id },
          data: {
            currentStock: { decrement: item.quantity },
          },
        });

        // Stock movement log
        await tx.stockMovement.create({
          data: {
            productId: product.id,
            variantId: item.variantId || null,
            locationId: locationId,
            quantity: -item.quantity,
            movementType: 'SALE',
            referenceDoc: existingSale.invoiceNumber,
            userId: cashierId,
            notes: `POS Sale Edit ${existingSale.invoiceNumber}`,
          },
        });
      }

      const labourCharge = Number(checkoutData.labourCharge || 0);
      const transportationCharge = Number(checkoutData.transportationCharge || 0);
      const itemsSubtotal = saleItemsToCreate.reduce((sum, i) => sum + i.totalAmount, 0);
      const grandTotal = itemsSubtotal + labourCharge + transportationCharge;
      const dueAmount = Math.max(0, grandTotal - checkoutData.paidAmount);

      // Update Sale record
      const updatedSale = await tx.sale.update({
        where: { id: existingSale.id },
        data: {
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

      // Update Customer Ledger & Balance
      let previousBalance = 0;
      let closingBalance = 0;

      if (customerId) {
        const customer = await tx.customer.findUnique({
          where: { id: customerId },
        });

        if (customer) {
          previousBalance = customer.currentBalance;
          closingBalance = previousBalance + (dueAmount > 0 ? dueAmount : 0);

          await tx.customer.update({
            where: { id: customerId },
            data: { currentBalance: closingBalance },
          });

          await tx.customerLedger.create({
            data: {
              customerId,
              saleId: updatedSale.id,
              description: `Sales Invoice Edit #${existingSale.invoiceNumber}`,
              debit: grandTotal,
              credit: checkoutData.paidAmount,
              balance: closingBalance,
              referenceNo: existingSale.invoiceNumber,
            },
          });
        }
      }

      return {
        success: true,
        sale: {
          ...updatedSale,
          previousBalance,
          closingBalance,
        },
      };
    });
  }
}
