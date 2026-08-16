import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CustomersService {
  constructor(private prisma: PrismaService) {}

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

    if (data.name && data.name.trim()) {
      const inputName = data.name.trim();
      if (inputName.toLowerCase() !== existing.name.trim().toLowerCase()) {
        const dupName = existingCustomers.find(
          (c) => c.id !== id && c.name.trim().toLowerCase() === inputName.toLowerCase()
        );
        if (dupName) {
          throw new BadRequestException(
            `Customer with name '${inputName}' already exists in database (Mobile: ${dupName.mobile})`
          );
        }
        updateData.name = inputName;
      }
    }

    if (data.mobile && data.mobile.trim()) {
      const inputMobile = data.mobile.trim();
      const normDigits = inputMobile.replace(/[^0-9]/g, '');
      if (normDigits !== existing.mobile.replace(/[^0-9]/g, '')) {
        const dupMobile = existingCustomers.find(
          (c) => c.id !== id && c.mobile.replace(/[^0-9]/g, '') === normDigits
        );
        if (dupMobile) {
          throw new BadRequestException(
            `Customer with mobile number '${inputMobile}' already exists in database (${dupMobile.name})`
          );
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
}
