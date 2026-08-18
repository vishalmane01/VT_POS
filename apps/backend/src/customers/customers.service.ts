import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CloudSyncService } from '../sync/cloud-sync.service';

@Injectable()
export class CustomersService {
  constructor(
    private prisma: PrismaService,
    private cloudSyncService: CloudSyncService,
  ) {}

  async findAll(query?: string) {
    const whereClause: any = { active: true };
    if (query && query.trim().length > 0) {
      const term = query.trim();
      whereClause.OR = [
        { name: { contains: term } },
        { mobile: { contains: term } },
        { gstin: { contains: term } },
      ];
    }

    const customers = await this.prisma.customer.findMany({
      where: whereClause,
      include: {
        sites: true,
      },
      orderBy: { name: 'asc' },
    });

    return { success: true, count: customers.length, customers };
  }

  async getDueCustomers() {
    const customers = await this.prisma.customer.findMany({
      where: {
        active: true,
        currentBalance: { gt: 0 },
      },
      orderBy: { currentBalance: 'desc' },
    });

    const totalDueAmount = customers.reduce((sum, c) => sum + (c.currentBalance || 0), 0);

    return {
      success: true,
      count: customers.length,
      totalDueAmount,
      customers,
    };
  }

  async findOne(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: {
        sites: true,
        ledgers: {
          orderBy: { date: 'asc' },
        },
        sales: {
          orderBy: { createdAt: 'desc' },
          include: { items: true },
          take: 20,
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return { success: true, customer };
  }

  async getPurchasedItems(customerId: string, query?: { search?: string; startDate?: string; endDate?: string; limit?: number }) {
    const customer = await this.prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    const whereClause: any = { customerId };

    if (query?.startDate || query?.endDate) {
      whereClause.createdAt = {};
      if (query.startDate) {
        whereClause.createdAt.gte = new Date(query.startDate);
      }
      if (query.endDate) {
        const end = new Date(query.endDate);
        end.setHours(23, 59, 59, 999);
        whereClause.createdAt.lte = end;
      }
    }

    const sales = await this.prisma.sale.findMany({
      where: whereClause,
      include: {
        items: {
          include: {
            product: {
              include: { category: true },
            },
          },
        },
        cashier: {
          select: { id: true, name: true, email: true },
        },
        payments: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const allItems: any[] = [];
    const productStatsMap = new Map<string, { productName: string; sku: string; totalQuantity: number; totalAmount: number; unitSymbol: string }>();

    for (const sale of sales) {
      for (const item of sale.items) {
        const key = item.productId || item.productName;
        const existing = productStatsMap.get(key);
        if (existing) {
          existing.totalQuantity += item.quantity;
          existing.totalAmount += item.totalAmount;
        } else {
          productStatsMap.set(key, {
            productName: item.productName,
            sku: item.sku,
            totalQuantity: item.quantity,
            totalAmount: item.totalAmount,
            unitSymbol: item.unitSymbol || 'Pcs',
          });
        }

        allItems.push({
          id: item.id,
          saleId: sale.id,
          invoiceNumber: sale.invoiceNumber,
          createdAt: sale.createdAt || sale.invoiceDate,
          paymentMethod: sale.paymentMethod,
          status: sale.status,
          cashierName: sale.cashier?.name || 'Staff',
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          categoryName: item.product?.category?.name || 'Hardware',
          quantity: item.quantity,
          unitSymbol: item.unitSymbol || 'Pcs',
          unitPrice: item.unitPrice,
          mrp: item.mrp,
          discountAmount: item.discountAmount,
          gstRate: item.gstRate,
          hsnSac: item.hsnSac,
          taxableAmount: item.taxableAmount,
          taxAmount: item.taxAmount,
          totalAmount: item.totalAmount,
          sale,
        });
      }
    }

    // Sort newest entry first (descending by createdAt)
    allItems.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Filter by search query if present
    let filteredItems = allItems;
    if (query?.search && query.search.trim().length > 0) {
      const term = query.search.trim().toLowerCase();
      filteredItems = allItems.filter(
        (item) =>
          item.productName.toLowerCase().includes(term) ||
          (item.sku && item.sku.toLowerCase().includes(term)) ||
          item.invoiceNumber.toLowerCase().includes(term) ||
          item.categoryName.toLowerCase().includes(term)
      );
    }

    if (query?.limit) {
      filteredItems = filteredItems.slice(0, Number(query.limit));
    }

    const totalOrdersCount = sales.length;
    const totalItemsPurchasedCount = allItems.length;
    const totalSpent = sales.reduce((acc, s) => acc + s.grandTotal, 0);
    const totalPaid = sales.reduce((acc, s) => acc + s.paidAmount, 0);
    const totalDue = sales.reduce((acc, s) => acc + s.dueAmount, 0);
    const avgOrderValue = totalOrdersCount > 0 ? totalSpent / totalOrdersCount : 0;

    const topPurchasedProducts = Array.from(productStatsMap.values())
      .sort((a, b) => b.totalQuantity - a.totalQuantity)
      .slice(0, 5);

    return {
      success: true,
      customer: {
        id: customer.id,
        name: customer.name,
        mobile: customer.mobile,
        address: customer.address,
        gstin: customer.gstin,
        customerType: customer.customerType,
        currentBalance: customer.currentBalance,
      },
      summary: {
        totalOrdersCount,
        totalItemsPurchasedCount,
        totalSpent,
        totalPaid,
        totalDue,
        avgOrderValue,
        topPurchasedProducts,
      },
      items: filteredItems,
      sales,
    };
  }

  async recordPayment(customerId: string, data: { amount: number; paymentMethod?: string; notes?: string; referenceNo?: string }) {
    const customer = await this.prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    const payAmount = Number(data.amount);
    if (isNaN(payAmount) || payAmount <= 0) {
      throw new BadRequestException('Please enter a valid payment amount');
    }

    const newBalance = customer.currentBalance - payAmount;

    // Update Customer Balance
    const updatedCustomer = await this.prisma.customer.update({
      where: { id: customerId },
      data: { currentBalance: newBalance },
    });

    // Create Payment Record
    const payment = await this.prisma.payment.create({
      data: {
        customerId,
        amount: payAmount,
        paymentMethod: data.paymentMethod || 'CASH',
        notes: data.notes || 'Credit Payment Received',
        referenceNo: data.referenceNo || null,
      },
    });

    // Create Ledger Entry
    const ledger = await this.prisma.customerLedger.create({
      data: {
        customerId,
        description: `Payment Received (${data.paymentMethod || 'CASH'})${data.notes ? ` - ${data.notes}` : ''}`,
        debit: 0,
        credit: payAmount,
        balance: newBalance,
        referenceNo: data.referenceNo || `PAY-${Date.now().toString().slice(-6)}`,
      },
    });

    return {
      success: true,
      message: `Payment of ₹${payAmount} recorded successfully`,
      customer: updatedCustomer,
      payment,
      ledger,
    };
  }

  async create(data: any) {
    if (!data.name || !data.name.trim()) {
      throw new BadRequestException('Customer name is required');
    }
    if (!data.mobile || !data.mobile.trim()) {
      throw new BadRequestException('Customer mobile number is required');
    }

    const inputName = data.name.trim();
    const inputMobile = data.mobile.trim();
    const normName = inputName.toLowerCase();
    const normDigits = inputMobile.replace(/[^0-9]/g, '');

    // Fetch existing active customer list for robust case & format duplicate check
    const existingCustomers = await this.prisma.customer.findMany({
      where: { active: true },
      select: { id: true, name: true, mobile: true },
    });

    // 1. Check duplicate mobile number
    const dupMobile = existingCustomers.find(
      (c) => c.mobile.replace(/[^0-9]/g, '') === normDigits
    );
    if (dupMobile) {
      throw new BadRequestException(
        `Customer with mobile number '${inputMobile}' already exists in database (${dupMobile.name})`
      );
    }

    // 2. Check duplicate customer name (case-insensitive)
    const dupName = existingCustomers.find(
      (c) => c.name.trim().toLowerCase() === normName
    );
    if (dupName) {
      throw new BadRequestException(
        `Customer with name '${inputName}' already exists in database (Mobile: ${dupName.mobile})`
      );
    }

    const openingBalance = data.openingBalance ? Number(data.openingBalance) : 0;
    const creditLimit = data.creditLimit !== undefined ? Number(data.creditLimit) : 50000;

    const customer = await this.prisma.customer.create({
      data: {
        name: inputName,
        mobile: inputMobile,
        email: data.email?.trim() || null,
        address: data.address?.trim() || null,
        gstin: data.gstin?.trim() || null,
        customerType: data.customerType || 'INDIVIDUAL',
        creditLimit: isNaN(creditLimit) ? 50000 : creditLimit,
        openingBalance: isNaN(openingBalance) ? 0 : openingBalance,
        currentBalance: isNaN(openingBalance) ? 0 : openingBalance,
        notes: data.notes?.trim() || null,
      },
    });

    // If opening balance > 0, create an initial ledger entry
    if (openingBalance > 0) {
      await this.prisma.customerLedger.create({
        data: {
          customerId: customer.id,
          description: 'Opening Credit Balance',
          debit: openingBalance,
          credit: 0,
          balance: openingBalance,
        },
      });
    }

    this.cloudSyncService.queueCustomerSync(customer.id);

    return { success: true, customer };
  }

  async update(id: string, data: any) {
    const existing = await this.prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Customer not found');
    }

    const existingCustomers = await this.prisma.customer.findMany({
      where: { active: true },
      select: { id: true, name: true, mobile: true },
    });

    const updateData: any = {};

    if (data.name !== undefined && data.name !== null && data.name.trim()) {
      const inputName = data.name.trim();
      if (inputName !== existing.name) {
        if (inputName.toLowerCase() !== existing.name.trim().toLowerCase()) {
          const dupName = existingCustomers.find(
            (c) => c.id !== id && c.name.trim().toLowerCase() === inputName.toLowerCase()
          );
          if (dupName) {
            throw new BadRequestException(
              `Customer with name '${inputName}' already exists in database (Mobile: ${dupName.mobile})`
            );
          }
        }
        updateData.name = inputName;
      }
    }

    if (data.mobile !== undefined && data.mobile !== null && data.mobile.trim()) {
      const inputMobile = data.mobile.trim();
      const normDigits = inputMobile.replace(/[^0-9]/g, '');
      if (inputMobile !== existing.mobile) {
        if (normDigits !== existing.mobile.replace(/[^0-9]/g, '')) {
          const dupMobile = existingCustomers.find(
            (c) => c.id !== id && c.mobile.replace(/[^0-9]/g, '') === normDigits
          );
          if (dupMobile) {
            throw new BadRequestException(
              `Customer with mobile number '${inputMobile}' already exists in database (${dupMobile.name})`
            );
          }
        }
        updateData.mobile = inputMobile;
      }
    }

    if (data.email !== undefined) updateData.email = data.email?.trim() || null;
    if (data.address !== undefined) updateData.address = data.address?.trim() || null;
    if (data.gstin !== undefined) updateData.gstin = data.gstin?.trim() || null;
    if (data.customerType) updateData.customerType = data.customerType;
    if (data.notes !== undefined) updateData.notes = data.notes?.trim() || null;
    if (data.active !== undefined) updateData.active = data.active;

    const updatedCustomer = await this.prisma.customer.update({
      where: { id },
      data: updateData,
    });

    this.cloudSyncService.queueCustomerSync(updatedCustomer.id);

    return { success: true, customer: updatedCustomer };
  }

  async delete(id: string) {
    const existing = await this.prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Customer not found');
    }

    try {
      await this.prisma.customer.delete({ where: { id } });
      return { success: true, message: 'Customer deleted successfully' };
    } catch (err) {
      // If customer has linked sales/ledgers, mark inactive instead of breaking FK constraints
      await this.prisma.customer.update({
        where: { id },
        data: { active: false },
      });
      return {
        success: true,
        message: 'Customer has associated transaction records and was marked inactive.',
      };
    }
  }

  async bulkImportCustomers(customerList: any[]) {
    if (!Array.isArray(customerList) || customerList.length === 0) {
      throw new BadRequestException('Customer array is empty or invalid');
    }

    let createdCount = 0;
    let updatedCount = 0;

    await this.prisma.$transaction(async (tx) => {
      for (const item of customerList) {
        const cleanName = item.name ? item.name.toString().trim() : '';
        const cleanMobile = item.mobile ? item.mobile.toString().trim() : '';
        if (!cleanName && !cleanMobile) continue;

        const creditLimit = Number(item.creditLimit || 50000);
        const openingBalance = Number(item.openingBalance || item.currentBalance || 0);

        let existing = null;
        if (cleanMobile) {
          existing = await tx.customer.findFirst({ where: { mobile: cleanMobile } });
        }
        if (!existing && cleanName) {
          existing = await tx.customer.findFirst({ where: { name: cleanName } });
        }

        if (existing) {
          await tx.customer.update({
            where: { id: existing.id },
            data: {
              name: cleanName || existing.name,
              address: item.address ? item.address.toString().trim() : existing.address,
              gstin: item.gstin ? item.gstin.toString().trim().toUpperCase() : existing.gstin,
              email: item.email ? item.email.toString().trim() : existing.email,
              customerType: item.customerType || existing.customerType || 'INDIVIDUAL',
              creditLimit: creditLimit > 0 ? creditLimit : existing.creditLimit,
            },
          });
          updatedCount++;
        } else {
          const newCust = await tx.customer.create({
            data: {
              name: cleanName || 'Walk-in Customer',
              mobile: cleanMobile || `MOB-${Date.now().toString().slice(-6)}`,
              email: item.email ? item.email.toString().trim() : null,
              address: item.address ? item.address.toString().trim() : null,
              gstin: item.gstin ? item.gstin.toString().trim().toUpperCase() : null,
              customerType: item.customerType || 'INDIVIDUAL',
              creditLimit: creditLimit,
              openingBalance: openingBalance,
              currentBalance: openingBalance,
            },
          });

          if (openingBalance > 0) {
            await tx.customerLedger.create({
              data: {
                customerId: newCust.id,
                description: 'Opening Credit Balance (Bulk Import)',
                debit: openingBalance,
                credit: 0,
                balance: openingBalance,
                referenceNo: 'OPEN-BAL',
              },
            });
          }
          createdCount++;
        }
      }
    });

    return {
      success: true,
      message: `Bulk import completed. Created: ${createdCount}, Updated: ${updatedCount}`,
      totalProcessed: customerList.length,
      createdCount,
      updatedCount,
    };
  }
}
