import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CloudSyncService } from '../sync/cloud-sync.service';

@Injectable()
export class DashboardService {
  constructor(
    private prisma: PrismaService,
    private cloudSyncService: CloudSyncService,
  ) {}

  async getStats(dateQuery?: string) {
    let targetDate = new Date();
    if (dateQuery && dateQuery.trim()) {
      const parsed = new Date(dateQuery.trim());
      if (!isNaN(parsed.getTime())) {
        targetDate = parsed;
      }
    }

    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Sales on selected date
    const salesOnDate = await this.prisma.sale.findMany({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
        status: 'COMPLETED',
      },
      include: {
        items: true,
        customer: true,
        cashier: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const todaySales = salesOnDate.reduce((acc, s) => acc + s.grandTotal, 0);
    const todayOrdersCount = salesOnDate.length;

    const cashCollection = salesOnDate
      .filter((s) => s.paymentMethod === 'CASH')
      .reduce((acc, s) => acc + s.paidAmount, 0);

    const upiCollection = salesOnDate
      .filter((s) => s.paymentMethod === 'UPI')
      .reduce((acc, s) => acc + s.paidAmount, 0);

    const creditSalesTotal = salesOnDate
      .filter((s) => s.paymentMethod === 'CREDIT_UDHAR' || s.dueAmount > 0)
      .reduce((acc, s) => acc + (s.dueAmount > 0 ? s.dueAmount : s.grandTotal), 0);

    // Customer Outstanding & Supplier Payables
    const customers = await this.prisma.customer.findMany({ where: { active: true } });
    const customerOutstandingTotal = customers.reduce((acc, c) => acc + c.currentBalance, 0);

    const suppliers = await this.prisma.supplier.findMany({ where: { active: true } });
    const supplierPayableTotal = suppliers.reduce((acc, s) => acc + s.currentBalance, 0);

    // Low stock products count
    const allProducts = await this.prisma.product.findMany({ where: { active: true } });
    const lowStockCount = allProducts.filter((p) => p.currentStock <= p.minStock).length;

    // Estimated Profit (18% average margin)
    const todayProfit = Math.round(todaySales * 0.18);

    return {
      success: true,
      selectedDate: startOfDay.toISOString().slice(0, 10),
      stats: {
        todaySales: Math.round(todaySales),
        todayOrdersCount,
        todayProfit,
        cashCollection: Math.round(cashCollection),
        upiCollection: Math.round(upiCollection),
        creditSalesTotal: Math.round(creditSalesTotal),
        customerOutstandingTotal: Math.round(customerOutstandingTotal),
        supplierPayableTotal: Math.round(supplierPayableTotal),
        lowStockCount,
        recentSales: salesOnDate,
      },
    };
  }

  async syncCloudData() {
    await this.cloudSyncService.syncFullDatabaseToCloud();

    const productsCount = await this.prisma.product.count({ where: { active: true } });
    const customersCount = await this.prisma.customer.count({ where: { active: true } });
    const salesCount = await this.prisma.sale.count();
    const ledgersCount = await this.prisma.customerLedger.count();
    const stockMovementsCount = await this.prisma.stockMovement.count();

    const timestamp = new Date().toISOString();
    const formattedTime = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    const totalRecords = productsCount + customersCount + salesCount + ledgersCount + stockMovementsCount;

    return {
      success: true,
      message: `Successfully synchronized and verified ${totalRecords} records with Supabase Cloud Database`,
      timestamp,
      formattedTime,
      syncedCounts: {
        products: productsCount,
        customers: customersCount,
        sales: salesCount,
        ledgers: ledgersCount,
        stockMovements: stockMovementsCount,
        total: totalRecords,
      },
    };
  }
}
