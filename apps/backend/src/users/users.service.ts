import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    const users = await this.prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return { success: true, count: users.length, users };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return { success: true, user };
  }

  async create(data: { name: string; email: string; password?: string; role?: string; active?: boolean }) {
    if (!data.name || !data.name.trim()) {
      throw new BadRequestException('User name is required');
    }
    if (!data.email || !data.email.trim()) {
      throw new BadRequestException('Email address is required');
    }
    if (!data.password || data.password.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters long');
    }

    const cleanEmail = data.email.trim().toLowerCase();

    const existing = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (existing) {
      throw new BadRequestException(`A user with email ${cleanEmail} already exists`);
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = await this.prisma.user.create({
      data: {
        name: data.name.trim(),
        email: cleanEmail,
        password: hashedPassword,
        role: data.role || 'CASHIER',
        active: data.active !== undefined ? data.active : true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        createdAt: true,
      },
    });

    return { success: true, user };
  }

  async update(
    id: string,
    data: { name?: string; email?: string; password?: string; role?: string; active?: boolean },
  ) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updateData: any = {};

    if (data.name && data.name.trim()) {
      updateData.name = data.name.trim();
    }

    if (data.email && data.email.trim()) {
      const cleanEmail = data.email.trim().toLowerCase();
      if (cleanEmail !== user.email) {
        const existing = await this.prisma.user.findUnique({
          where: { email: cleanEmail },
        });
        if (existing) {
          throw new BadRequestException(`Email ${cleanEmail} is already in use by another user`);
        }
        updateData.email = cleanEmail;
      }
    }

    if (data.role) {
      updateData.role = data.role;
    }

    if (data.active !== undefined) {
      updateData.active = data.active;
    }

    if (data.password && data.password.trim().length > 0) {
      if (data.password.trim().length < 6) {
        throw new BadRequestException('Password must be at least 6 characters long');
      }
      updateData.password = await bcrypt.hash(data.password.trim(), 10);
    }

    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        updatedAt: true,
      },
    });

    return { success: true, user: updatedUser };
  }

  async delete(id: string, currentUserId?: string) {
    if (currentUserId && id === currentUserId) {
      throw new BadRequestException('You cannot delete your own logged-in account');
    }

    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    try {
      await this.prisma.user.delete({ where: { id } });
      return { success: true, message: 'User deleted successfully' };
    } catch (err) {
      // If user has foreign key constraints (sales, stockMovements, etc.), deactivate instead of hard delete
      await this.prisma.user.update({
        where: { id },
        data: { active: false },
      });
      return {
        success: true,
        message: 'User has transaction history and was marked inactive instead of hard deletion.',
      };
    }
  }
}
