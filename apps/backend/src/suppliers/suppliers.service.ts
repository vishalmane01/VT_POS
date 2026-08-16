import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SuppliersService {
  constructor(private prisma: PrismaService) {}

  async findAll(query?: string) {
    const whereClause: any = { active: true };
    if (query && query.trim().length > 0) {
      const term = query.trim();
      whereClause.OR = [
        { name: { contains: term } },
        { company: { contains: term } },
        { mobile: { contains: term } },
        { gstin: { contains: term } },
      ];
    }

    const suppliers = await this.prisma.supplier.findMany({
      where: whereClause,
      include: {
        purchases: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        ledgers: {
          orderBy: { date: 'desc' },
          take: 10,
        },
      },
      orderBy: { name: 'asc' },
    });

    return { success: true, count: suppliers.length, suppliers };
  }

  async findOne(id: string) {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id },
      include: {
        purchases: {
          include: { items: true },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        ledgers: {
          orderBy: { date: 'asc' },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    });

    if (!supplier) {
      throw new NotFoundException('Supplier not found');
    }

    return { success: true, supplier };
  }

  async create(data: any) {
    if (!data.name || !data.name.trim()) {
      throw new BadRequestException('Supplier name is required');
    }
    if (!data.company || !data.company.trim()) {
      throw new BadRequestException('Company / Firm name is required');
    }
    if (!data.mobile || !data.mobile.trim()) {
      throw new BadRequestException('Supplier mobile number is required');
    }

    const inputName = data.name.trim();
    const inputMobile = data.mobile.trim();

    const existingSupplier = await this.prisma.supplier.findFirst({
      where: { mobile: inputMobile, active: true },
    });

    if (existingSupplier) {
      throw new BadRequestException(
        `Supplier with mobile number '${inputMobile}' already exists (${existingSupplier.name})`
      );
    }

    const openingBalance = data.openingBalance ? Number(data.openingBalance) : 0;

    const supplier = await this.prisma.supplier.create({
      data: {
        name: inputName,
        company: data.company.trim(),
        mobile: inputMobile,
        email: data.email?.trim() || null,
        address: data.address?.trim() || null,
        gstin: data.gstin?.trim() || null,
        paymentTerms: data.paymentTerms?.trim() || 'Net 30 Days',
        openingBalance: isNaN(openingBalance) ? 0 : openingBalance,
        currentBalance: isNaN(openingBalance) ? 0 : openingBalance,
      },
    });

    if (openingBalance > 0) {
      await this.prisma.supplierLedger.create({
        data: {
          supplierId: supplier.id,
          description: 'Opening Payable Balance',
          debit: 0,
          credit: openingBalance,
          balance: openingBalance,
        },
      });
    }

    return { success: true, supplier };
  }

  async update(id: string, data: any) {
    const existing = await this.prisma.supplier.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Supplier not found');
    }

    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.company !== undefined) updateData.company = data.company.trim();
    if (data.mobile !== undefined) updateData.mobile = data.mobile.trim();
    if (data.email !== undefined) updateData.email = data.email?.trim() || null;
    if (data.address !== undefined) updateData.address = data.address?.trim() || null;
    if (data.gstin !== undefined) updateData.gstin = data.gstin?.trim() || null;
    if (data.paymentTerms !== undefined) updateData.paymentTerms = data.paymentTerms?.trim() || null;
    if (data.active !== undefined) updateData.active = data.active;

    const updatedSupplier = await this.prisma.supplier.update({
      where: { id },
      data: updateData,
    });

    return { success: true, supplier: updatedSupplier };
  }

  async recordPayment(supplierId: string, data: { amount: number; paymentMethod?: string; notes?: string; referenceNo?: string }) {
    const supplier = await this.prisma.supplier.findUnique({ where: { id: supplierId } });
    if (!supplier) {
      throw new NotFoundException('Supplier not found');
    }

    const payAmount = Number(data.amount);
    if (isNaN(payAmount) || payAmount <= 0) {
      throw new BadRequestException('Please enter a valid payment amount');
    }

    const newBalance = supplier.currentBalance - payAmount;

    const updatedSupplier = await this.prisma.supplier.update({
      where: { id: supplierId },
      data: { currentBalance: newBalance },
    });

    const payment = await this.prisma.payment.create({
      data: {
        supplierId,
        amount: payAmount,
        paymentMethod: data.paymentMethod || 'BANK_TRANSFER',
        notes: data.notes || 'Supplier Payment Made',
        referenceNo: data.referenceNo || null,
      },
    });

    const ledger = await this.prisma.supplierLedger.create({
      data: {
        supplierId,
        description: `Payment Made (${data.paymentMethod || 'BANK_TRANSFER'})${data.notes ? ` - ${data.notes}` : ''}`,
        debit: payAmount,
        credit: 0,
        balance: newBalance,
        referenceNo: data.referenceNo || `PAY-SUP-${Date.now().toString().slice(-6)}`,
      },
    });

    return {
      success: true,
      message: `Payment of ₹${payAmount} to supplier recorded successfully`,
      supplier: updatedSupplier,
      payment,
      ledger,
    };
  }

  async delete(id: string) {
    const existing = await this.prisma.supplier.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Supplier not found');
    }

    try {
      await this.prisma.supplier.delete({ where: { id } });
      return { success: true, message: 'Supplier deleted successfully' };
    } catch (err) {
      await this.prisma.supplier.update({
        where: { id },
        data: { active: false },
      });
      return {
        success: true,
        message: 'Supplier has associated purchase records and was marked inactive.',
      };
    }
  }
}
