import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  async search(query?: string, categoryId?: string, brandId?: string) {
    const whereClause: any = { active: true };

    if (categoryId) {
      whereClause.OR = [
        { categoryId: categoryId },
        { subcategoryId: categoryId },
      ];
    }

    if (brandId) {
      whereClause.brandId = brandId;
    }

    if (query && query.trim().length > 0) {
      const term = query.trim();
      whereClause.AND = [
        {
          OR: [
            { name: { contains: term } },
            { productCode: { contains: term } },
            { sku: { contains: term } },
            { description: { contains: term } },
            { brand: { name: { contains: term } } },
            { category: { name: { contains: term } } },
          ],
        },
      ];
    }

    const products = await this.prisma.product.findMany({
      where: whereClause,
      include: {
        category: true,
        subcategory: true,
        brand: true,
        unit: true,
        variants: { where: { active: true } },
        specifications: true,
        serialNumbers: { where: { status: 'AVAILABLE' } },
      },
      orderBy: { name: 'asc' },
    });

    return { success: true, count: products.length, products };
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        subcategory: true,
        brand: true,
        unit: true,
        variants: true,
        specifications: true,
        serialNumbers: true,
      },
    });

    return { success: true, product };
  }
}
