import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { SuppliersService } from './suppliers.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('suppliers')
@UseGuards(JwtAuthGuard)
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Get()
  async getSuppliers(@Query('q') query?: string) {
    return this.suppliersService.findAll(query);
  }

  @Get(':id')
  async getSupplierById(@Param('id') id: string) {
    return this.suppliersService.findOne(id);
  }

  @Post()
  async createSupplier(@Body() body: any) {
    return this.suppliersService.create(body);
  }

  @Put(':id')
  async updateSupplier(@Param('id') id: string, @Body() body: any) {
    return this.suppliersService.update(id, body);
  }

  @Post(':id/payments')
  async recordPayment(@Param('id') id: string, @Body() body: any) {
    return this.suppliersService.recordPayment(id, body);
  }

  @Delete(':id')
  async deleteSupplier(@Param('id') id: string) {
    return this.suppliersService.delete(id);
  }
}
