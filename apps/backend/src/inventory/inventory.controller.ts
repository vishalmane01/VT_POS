import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ProductInput, StockAdjustInput } from '@hardware-pos/validation';

@Controller('inventory')
@UseGuards(JwtAuthGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  async getInventory(@Query('q') query?: string) {
    return this.inventoryService.getInventory(query);
  }

  @Post('products')
  async createProduct(@Body() body: ProductInput) {
    return this.inventoryService.createProduct(body);
  }

  @Patch('products/:id')
  async updateProduct(@Param('id') id: string, @Body() body: Partial<ProductInput>) {
    return this.inventoryService.updateProduct(id, body);
  }

  @Delete('products/:id')
  async deleteProduct(@Param('id') id: string) {
    return this.inventoryService.deleteProduct(id);
  }

  @Post('adjust')
  async adjustStock(@Body() body: StockAdjustInput, @Request() req: any) {
    return this.inventoryService.adjustStock(body, req.user.id);
  }

  @Post('bulk-import')
  async bulkImportProducts(@Body() body: { products: any[] }, @Request() req: any) {
    return this.inventoryService.bulkImportProducts(body.products, req.user?.id);
  }

  @Get('movements')
  async getMovements(@Query('productId') productId?: string) {
    return this.inventoryService.getMovements(productId);
  }
}
