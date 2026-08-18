import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

function formatLocalTimestamp(date: Date | string | null | undefined): string | null {
  if (!date) return null;
  const d = new Date(date);
  if (isNaN(d.getTime())) return null;
  const pad = (n: number) => n.toString().padStart(2, '0');
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  const seconds = pad(d.getSeconds());
  const ms = d.getMilliseconds().toString().padStart(3, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${ms}`;
}

@Injectable()
export class CloudSyncService implements OnModuleInit {
  private readonly logger = new Logger(CloudSyncService.name);
  private supabaseUrl: string | null = null;
  private supabaseApiKey: string | null = null;
  private isSyncing = false;
  private lastSyncTime: Date = new Date(Date.now() - 15 * 60 * 1000);

  constructor(private prisma: PrismaService) {
    this.supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || null;
    this.supabaseApiKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || null;
  }

  onModuleInit() {
    setTimeout(() => {
      this.syncFullDatabaseToCloud().catch((err) => {
        this.logger.error(`Bootup cloud sync worker error: ${err.message}`);
      });
    }, 3000);

    setInterval(() => {
      this.detectAndSyncIncrementalChanges().catch((err) => {
        this.logger.debug(`Incremental change detector tick: ${err.message}`);
      });
    }, 60 * 1000);
  }

  queueSaleSync(saleId: string) {
    setImmediate(async () => {
      try {
        await this.syncSaleRecord(saleId);
      } catch (err: any) {
        this.logger.error(`Deferred cloud sync error for sale ${saleId}: ${err.message}`);
      }
    });
  }

  queueCustomerSync(customerId: string) {
    setImmediate(async () => {
      try {
        await this.syncCustomerRecord(customerId);
      } catch (err: any) {
        this.logger.error(`Deferred cloud sync error for customer ${customerId}: ${err.message}`);
      }
    });
  }

  queueProductSync(productId: string) {
    setImmediate(async () => {
      try {
        await this.syncProductRecord(productId);
      } catch (err: any) {
        this.logger.error(`Deferred cloud sync error for product ${productId}: ${err.message}`);
      }
    });
  }

  async detectAndSyncIncrementalChanges() {
    if (this.isSyncing || !this.supabaseUrl || !this.supabaseApiKey) return;
    this.isSyncing = true;

    const scanStart = new Date();
    try {
      this.logger.log(`🔍 Incremental Change Detector scanning changes since ${this.lastSyncTime.toLocaleTimeString()}...`);

      const changedCustomers = await this.prisma.customer.findMany({
        where: { updatedAt: { gte: this.lastSyncTime } },
      });
      for (const c of changedCustomers) {
        await this.syncCustomerRecord(c.id);
      }

      const changedProducts = await this.prisma.product.findMany({
        where: { updatedAt: { gte: this.lastSyncTime } },
      });
      for (const p of changedProducts) {
        await this.syncProductRecord(p.id);
      }

      const newSales = await this.prisma.sale.findMany({
        where: { createdAt: { gte: this.lastSyncTime } },
        select: { id: true },
      });
      for (const s of newSales) {
        await this.syncSaleRecord(s.id);
      }

      const newLedgers = await this.prisma.customerLedger.findMany({
        where: { date: { gte: this.lastSyncTime } },
      });
      for (const l of newLedgers) {
        await this.postToSupabase('CustomerLedger', {
          id: l.id,
          customerId: l.customerId,
          saleId: l.saleId,
          date: formatLocalTimestamp(l.date),
          description: l.description,
          debit: l.debit,
          credit: l.credit,
          balance: l.balance,
          referenceNo: l.referenceNo,
        }, 'id');
      }

      const newPayments = await this.prisma.payment.findMany({
        where: { createdAt: { gte: this.lastSyncTime } },
      });
      for (const p of newPayments) {
        await this.postToSupabase('Payment', {
          id: p.id,
          saleId: p.saleId,
          customerId: p.customerId,
          supplierId: p.supplierId,
          amount: p.amount,
          paymentMethod: p.paymentMethod,
          referenceNo: p.referenceNo,
          notes: p.notes,
          createdAt: formatLocalTimestamp(p.createdAt),
        }, 'id');
      }

      const totalChanges = changedCustomers.length + changedProducts.length + newSales.length + newLedgers.length + newPayments.length;
      if (totalChanges > 0) {
        this.logger.log(`✅ Synced ${totalChanges} detected incremental changes to Supabase Cloud.`);
      }

      this.lastSyncTime = scanStart;
    } catch (err: any) {
      this.logger.error(`Incremental sync scan error: ${err.message}`);
    } finally {
      this.isSyncing = false;
    }
  }

  async syncCustomerRecord(customerId: string) {
    if (!this.supabaseUrl || !this.supabaseApiKey) return;
    const c = await this.prisma.customer.findUnique({ where: { id: customerId } });
    if (!c) return;

    await this.postToSupabase('Customer', {
      id: c.id,
      name: c.name,
      mobile: c.mobile,
      email: c.email,
      address: c.address,
      gstin: c.gstin,
      customerType: c.customerType,
      creditLimit: c.creditLimit,
      openingBalance: c.openingBalance,
      currentBalance: c.currentBalance,
      notes: c.notes,
      active: c.active,
      createdAt: formatLocalTimestamp(c.createdAt),
      updatedAt: formatLocalTimestamp(c.updatedAt),
    }, 'mobile');
  }

  async syncProductRecord(productId: string) {
    if (!this.supabaseUrl || !this.supabaseApiKey) return;
    const p = await this.prisma.product.findUnique({ where: { id: productId } });
    if (!p) return;

    await this.postToSupabase('Product', {
      id: p.id,
      name: p.name,
      productCode: p.productCode,
      sku: p.sku,
      categoryId: p.categoryId,
      subcategoryId: p.subcategoryId,
      brandId: p.brandId,
      unitId: p.unitId,
      purchasePrice: p.purchasePrice,
      costPrice: p.costPrice,
      mrp: p.mrp,
      sellingPrice: p.sellingPrice,
      contractorPrice: p.contractorPrice,
      wholesalePrice: p.wholesalePrice,
      dealerPrice: p.dealerPrice,
      gstRate: p.gstRate,
      hsnSac: p.hsnSac,
      minStock: p.minStock,
      currentStock: p.currentStock,
      description: p.description,
      imageUrl: p.imageUrl,
      active: p.active,
      createdAt: formatLocalTimestamp(p.createdAt),
      updatedAt: formatLocalTimestamp(p.updatedAt),
    }, 'sku');
  }

  async syncSaleRecord(saleId: string) {
    if (!this.supabaseUrl || !this.supabaseApiKey) return;

    const sale = await this.prisma.sale.findUnique({
      where: { id: saleId },
      include: { items: true, customer: true, cashier: true },
    });

    if (!sale) return;

    if (sale.cashier) {
      await this.postToSupabase('User', {
        id: sale.cashier.id,
        name: sale.cashier.name,
        email: sale.cashier.email,
        password: sale.cashier.password,
        role: sale.cashier.role,
        active: sale.cashier.active,
        createdAt: formatLocalTimestamp(sale.cashier.createdAt),
        updatedAt: formatLocalTimestamp(sale.cashier.updatedAt),
      }, 'email');
    }

    if (sale.customer) {
      await this.syncCustomerRecord(sale.customer.id);
    }

    await this.postToSupabase('Sale', {
      id: sale.id,
      invoiceNumber: sale.invoiceNumber,
      invoiceDate: formatLocalTimestamp(sale.invoiceDate),
      customerId: sale.customerId,
      customerName: sale.customerName,
      customerMobile: sale.customerMobile,
      customerAddress: sale.customerAddress,
      customerType: sale.customerType,
      subtotal: sale.subtotal,
      discountTotal: sale.discountTotal,
      taxTotal: sale.taxTotal,
      cgstTotal: sale.cgstTotal,
      sgstTotal: sale.sgstTotal,
      igstTotal: sale.igstTotal,
      labourCharge: sale.labourCharge,
      transportationCharge: sale.transportationCharge,
      grandTotal: sale.grandTotal,
      paidAmount: sale.paidAmount,
      dueAmount: sale.dueAmount,
      paymentMethod: sale.paymentMethod,
      status: sale.status,
      cashierId: sale.cashierId,
      notes: sale.notes,
      createdAt: formatLocalTimestamp(sale.createdAt),
    }, 'invoiceNumber');

    for (const item of sale.items) {
      await this.syncProductRecord(item.productId);

      await this.postToSupabase('SaleItem', {
        id: item.id,
        saleId: item.saleId,
        productId: item.productId,
        variantId: item.variantId,
        productName: item.productName,
        sku: item.sku,
        unitSymbol: item.unitSymbol,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        mrp: item.mrp,
        discountPercentage: item.discountPercentage,
        discountAmount: item.discountAmount,
        gstRate: item.gstRate,
        hsnSac: item.hsnSac,
        taxableAmount: item.taxableAmount,
        taxAmount: item.taxAmount,
        totalAmount: item.totalAmount,
      }, 'id');
    }

    this.logger.log(`✅ Cloud Sync completed for Invoice #${sale.invoiceNumber}`);
  }

  async syncFullDatabaseToCloud() {
    if (this.isSyncing || !this.supabaseUrl || !this.supabaseApiKey) return;
    this.isSyncing = true;

    try {
      this.logger.log('🚀 Synchronizing 100% of all shop data to Supabase Cloud with local IST timestamps...');

      const users = await this.prisma.user.findMany();
      for (const u of users) {
        await this.postToSupabase('User', {
          id: u.id,
          name: u.name,
          email: u.email,
          password: u.password,
          role: u.role,
          active: u.active,
          createdAt: formatLocalTimestamp(u.createdAt),
          updatedAt: formatLocalTimestamp(u.updatedAt),
        }, 'email');
      }

      const categories = await this.prisma.category.findMany();
      for (const c of categories) {
        await this.postToSupabase('Category', {
          id: c.id,
          name: c.name,
          code: c.code,
          parentId: c.parentId,
          active: c.active,
          createdAt: formatLocalTimestamp(c.createdAt),
        }, 'code');
      }

      const brands = await this.prisma.brand.findMany();
      for (const b of brands) {
        await this.postToSupabase('Brand', {
          id: b.id,
          name: b.name,
          code: b.code,
          description: b.description,
          active: b.active,
          createdAt: formatLocalTimestamp(b.createdAt),
        }, 'code');
      }

      const units = await this.prisma.unit.findMany();
      for (const u of units) {
        await this.postToSupabase('Unit', {
          id: u.id,
          name: u.name,
          symbol: u.symbol,
          allowDecimals: u.allowDecimals,
          active: u.active,
        }, 'symbol');
      }

      const products = await this.prisma.product.findMany();
      for (const p of products) {
        await this.syncProductRecord(p.id);
      }

      const customers = await this.prisma.customer.findMany();
      for (const c of customers) {
        await this.syncCustomerRecord(c.id);
      }

      const ledgers = await this.prisma.customerLedger.findMany();
      for (const l of ledgers) {
        await this.postToSupabase('CustomerLedger', {
          id: l.id,
          customerId: l.customerId,
          saleId: l.saleId,
          date: formatLocalTimestamp(l.date),
          description: l.description,
          debit: l.debit,
          credit: l.credit,
          balance: l.balance,
          referenceNo: l.referenceNo,
        }, 'id');
      }

      const suppliers = await this.prisma.supplier.findMany();
      for (const s of suppliers) {
        await this.postToSupabase('Supplier', {
          id: s.id,
          name: s.name,
          company: s.company,
          mobile: s.mobile,
          email: s.email,
          address: s.address,
          gstin: s.gstin,
          paymentTerms: s.paymentTerms,
          openingBalance: s.openingBalance,
          currentBalance: s.currentBalance,
          active: s.active,
          createdAt: formatLocalTimestamp(s.createdAt),
        }, 'mobile');
      }

      const sales = await this.prisma.sale.findMany({ select: { id: true } });
      for (const s of sales) {
        await this.syncSaleRecord(s.id);
      }

      const payments = await this.prisma.payment.findMany();
      for (const p of payments) {
        await this.postToSupabase('Payment', {
          id: p.id,
          saleId: p.saleId,
          customerId: p.customerId,
          supplierId: p.supplierId,
          amount: p.amount,
          paymentMethod: p.paymentMethod,
          referenceNo: p.referenceNo,
          notes: p.notes,
          createdAt: formatLocalTimestamp(p.createdAt),
        }, 'id');
      }

      const expenses = await this.prisma.expense.findMany();
      for (const e of expenses) {
        await this.postToSupabase('Expense', {
          id: e.id,
          category: e.category,
          amount: e.amount,
          paymentMethod: e.paymentMethod,
          description: e.description,
          userId: e.userId,
          date: formatLocalTimestamp(e.date),
        }, 'id');
      }

      const stockMovements = await this.prisma.stockMovement.findMany();
      for (const sm of stockMovements) {
        await this.postToSupabase('StockMovement', {
          id: sm.id,
          productId: sm.productId,
          variantId: sm.variantId,
          locationId: sm.locationId,
          quantity: sm.quantity,
          movementType: sm.movementType,
          referenceDoc: sm.referenceDoc,
          userId: sm.userId,
          notes: sm.notes,
          createdAt: formatLocalTimestamp(sm.createdAt),
        }, 'id');
      }

      const settings = await this.prisma.systemSettings.findMany();
      for (const st of settings) {
        await this.postToSupabase('SystemSettings', {
          id: st.id,
          shopName: st.shopName,
          shopAddress: st.shopAddress,
          shopMobile: st.shopMobile,
          shopEmail: st.shopEmail,
          gstin: st.gstin,
          currency: st.currency,
          thermalPaperSize: st.thermalPaperSize,
          termsAndConditions: st.termsAndConditions,
        }, 'id');
      }

      this.logger.log('🎉 100% of all shop data synchronized with Supabase Cloud!');
      this.lastSyncTime = new Date();
    } catch (err: any) {
      this.logger.error(`Error during full cloud sync: ${err.message}`);
    } finally {
      this.isSyncing = false;
    }
  }

  private async postToSupabase(table: string, payload: any, onConflictKey: string = 'id') {
    if (!this.supabaseUrl || !this.supabaseApiKey) return;

    const url = `${this.supabaseUrl}/rest/v1/${table}?on_conflict=${onConflictKey}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: this.supabaseApiKey,
        Authorization: `Bearer ${this.supabaseApiKey}`,
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok && response.status !== 409) {
      const errText = await response.text();
      this.logger.error(`Supabase API ${table} response (${response.status}): ${errText}`);
    }
  }
}
