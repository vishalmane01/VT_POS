import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    const categories = await this.prisma.category.findMany({
      where: { parentId: null, active: true },
      include: {
        children: {
          where: { active: true },
        },
      },
      orderBy: { name: 'asc' },
    });
    return { success: true, categories };
  }

  async findBrands() {
    const brands = await this.prisma.brand.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
    });
    return { success: true, brands };
  }

  async findUnits() {
    const units = await this.prisma.unit.findMany({
      where: { active: true },
      include: {
        fromConversions: {
          include: { toUnit: true },
        },
      },
      orderBy: { name: 'asc' },
    });
    return { success: true, units };
  }

  async createUnit(data: { name: string; symbol: string; allowDecimals: boolean }) {
    const existing = await this.prisma.unit.findUnique({
      where: { symbol: data.symbol },
    });

    if (existing) {
      throw new BadRequestException(`Unit symbol ${data.symbol} already exists`);
    }

    const unit = await this.prisma.unit.create({
      data: {
        name: data.name,
        symbol: data.symbol,
        allowDecimals: data.allowDecimals,
        active: true,
      },
    });

    return { success: true, message: 'Unit created successfully', unit };
  }

  async createCategory(data: { name: string }) {
    const trimmedName = data.name.trim();
    if (!trimmedName) {
      throw new BadRequestException('Category name is required');
    }

    const code = trimmedName.toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 15);
    const existing = await this.prisma.category.findFirst({
      where: { name: { equals: trimmedName } },
    });

    if (existing) {
      if (!existing.active) {
        const updated = await this.prisma.category.update({
          where: { id: existing.id },
          data: { active: true },
        });
        return { success: true, message: 'Category reactivated successfully', category: updated };
      }
      throw new BadRequestException(`Category "${trimmedName}" already exists`);
    }

    const category = await this.prisma.category.create({
      data: {
        name: trimmedName,
        code: `${code}_${Date.now().toString().slice(-4)}`,
        active: true,
      },
    });

    return { success: true, message: 'Category created successfully', category };
  }

  async deleteCategory(id: string) {
    const existing = await this.prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new BadRequestException('Category not found');
    }

    try {
      await this.prisma.category.delete({ where: { id } });
    } catch {
      await this.prisma.category.update({
        where: { id },
        data: { active: false },
      });
    }

    return { success: true, message: 'Category deleted successfully' };
  }
}
