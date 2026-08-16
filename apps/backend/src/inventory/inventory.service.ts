import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProductInput, StockAdjustInput } from '@hardware-pos/validation';

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  // 1. Get all inventory items with location breakdown
  async getInventory(query?: string) {
    const whereClause: any = { active: true };
    if (query && query.trim().length > 0) {
      const term = query.trim();
      whereClause.OR = [
        { name: { contains: term } },
        { productCode: { contains: term } },
        { sku: { contains: term } },
      ];
    }

    const products = await this.prisma.product.findMany({
      where: whereClause,
      include: {
        category: true,
        brand: true,
        unit: true,
        variants: { where: { active: true } },
      },
      orderBy: { name: 'asc' },
    });

    return { success: true, count: products.length, products };
  }

  // 2. Add new Product to Inventory
  async createProduct(data: any) {
    const cleanCode = data.productCode?.trim() || `PRD-${Date.now().toString().slice(-6)}`;
    const cleanSku = data.sku?.trim() || `SKU-${cleanCode}`;

    // Check duplicate code or sku
    const existingCode = await this.prisma.product.findFirst({
      where: {
        OR: [{ productCode: cleanCode }, { sku: cleanSku }],
      },
    });

    if (existingCode) {
      throw new BadRequestException(`Product code ${cleanCode} already exists`);
    }

    const defaultLocation = await this.prisma.warehouseLocation.findFirst({
      where: { isDefault: true },
    });

    const purchasePrice = data.purchasePrice !== undefined && data.purchasePrice !== '' ? Number(data.purchasePrice) : 0;
    const sellingPrice = data.sellingPrice !== undefined && data.sellingPrice !== '' ? Number(data.sellingPrice) : 0;
    const mrp = data.mrp !== undefined && data.mrp !== '' ? Number(data.mrp) : sellingPrice;

    const product = await this.prisma.product.create({
      data: {
        name: data.name.trim(),
        productCode: cleanCode,
        sku: cleanSku,
        categoryId: data.categoryId,
        subcategoryId: data.subcategoryId || null,
        brandId: data.brandId && data.brandId.trim() ? data.brandId : null,
        unitId: data.unitId,
        purchasePrice,
        costPrice: purchasePrice,
        mrp,
        sellingPrice,
        contractorPrice: sellingPrice,
        wholesalePrice: sellingPrice,
        dealerPrice: sellingPrice,
        gstRate: data.gstRate !== undefined && data.gstRate !== '' ? Number(data.gstRate) : 18,
        hsnSac: data.hsnSac || '7318',
        minStock: data.minStock !== undefined && data.minStock !== '' ? Number(data.minStock) : 5,
        currentStock: data.currentStock !== undefined && data.currentStock !== '' ? Number(data.currentStock) : 0,
        description: data.description || null,
      },
    });

    // Record opening stock movement if stock > 0
    if (data.currentStock > 0 && defaultLocation) {
      const adminUser = await this.prisma.user.findFirst();
      if (adminUser) {
        await this.prisma.stockMovement.create({
          data: {
            productId: product.id,
            locationId: defaultLocation.id,
            quantity: data.currentStock,
            movementType: 'OPENING_STOCK',
            userId: adminUser.id,
            notes: 'Initial Product Stock Entry',
          },
        });
      }
    }

    return { success: true, message: 'Product added to inventory successfully', product };
  }

  // 3. Edit / Update Product & Stock
  async updateProduct(id: string, data: Partial<ProductInput>) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.mrp !== undefined && { mrp: data.mrp }),
        ...(data.sellingPrice !== undefined && { sellingPrice: data.sellingPrice }),
        ...(data.contractorPrice !== undefined && { contractorPrice: data.contractorPrice }),
        ...(data.wholesalePrice !== undefined && { wholesalePrice: data.wholesalePrice }),
        ...(data.dealerPrice !== undefined && { dealerPrice: data.dealerPrice }),
        ...(data.minStock !== undefined && { minStock: data.minStock }),
        ...(data.description !== undefined && { description: data.description }),
      },
    });

    return { success: true, message: 'Product updated successfully', product: updated };
  }

  // 4. Adjust Stock (Add or Decrease Stock)
  async adjustStock(adjustData: StockAdjustInput, userId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: adjustData.productId },
    });

    if (!product) {
      throw new NotFoundException(`Product not found`);
    }

    const defaultLocation = await this.prisma.warehouseLocation.findFirst({
      where: { isDefault: true },
    });

    const newStock = product.currentStock + adjustData.quantityDelta;
    if (newStock < 0) {
      throw new BadRequestException(`Cannot adjust stock below 0. Current: ${product.currentStock}`);
    }

    const updatedProduct = await this.prisma.product.update({
      where: { id: product.id },
      data: { currentStock: newStock },
    });

    if (defaultLocation) {
      await this.prisma.stockMovement.create({
        data: {
          productId: product.id,
          locationId: defaultLocation.id,
          quantity: adjustData.quantityDelta,
          movementType: adjustData.movementType || 'ADJUSTMENT',
          userId,
          notes: adjustData.notes || 'Manual stock adjustment',
        },
      });
    }

    return {
      success: true,
      message: `Stock updated successfully. New Stock: ${updatedProduct.currentStock}`,
      product: updatedProduct,
    };
  }

  // 5. Soft Delete / Deactivate Product from Inventory
  async deleteProduct(id: string) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Product not found');
    }

    await this.prisma.product.update({
      where: { id },
      data: { active: false },
    });

    return { success: true, message: 'Product deactivated from inventory successfully' };
  }

  // 6. Get Stock Movements Audit Log
  async getMovements(productId?: string) {
    const whereClause: any = {};
    if (productId) {
      whereClause.productId = productId;
    }

    const movements = await this.prisma.stockMovement.findMany({
      where: whereClause,
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { name: true, productCode: true, sku: true } },
        location: { select: { name: true } },
        user: { select: { name: true } },
      },
    });

    return { success: true, count: movements.length, movements };
  }
}
