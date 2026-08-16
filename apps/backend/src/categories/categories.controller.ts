import { Controller, Get, Post, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('categories')
@UseGuards(JwtAuthGuard)
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  async getCategories() {
    return this.categoriesService.findAll();
  }

  @Post()
  async createCategory(@Body() body: { name: string; description?: string }) {
    return this.categoriesService.createCategory(body);
  }

  @Delete(':id')
  async deleteCategory(@Param('id') id: string) {
    return this.categoriesService.deleteCategory(id);
  }

  @Get('brands')
  async getBrands() {
    return this.categoriesService.findBrands();
  }

  @Get('units')
  async getUnits() {
    return this.categoriesService.findUnits();
  }

  @Post('units')
  async createUnit(@Body() body: { name: string; symbol: string; allowDecimals: boolean }) {
    return this.categoriesService.createUnit(body);
  }
}
