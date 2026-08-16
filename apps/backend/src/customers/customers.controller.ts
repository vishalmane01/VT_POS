import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { CustomersService } from './customers.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('customers')
@UseGuards(JwtAuthGuard)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  async getCustomers(@Query('q') query?: string) {
    return this.customersService.findAll(query);
  }

  @Get('due/list')
  async getDueCustomers() {
    return this.customersService.getDueCustomers();
  }

  @Post('bulk-import')
  async bulkImportCustomers(@Body() body: { customers: any[] }) {
    return this.customersService.bulkImportCustomers(body.customers || []);
  }

  @Get(':id')
  async getCustomerById(@Param('id') id: string) {
    return this.customersService.findOne(id);
  }

  @Get(':id/purchased-items')
  async getCustomerPurchasedItems(
    @Param('id') id: string,
    @Query('search') search?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('limit') limit?: number,
  ) {
    return this.customersService.getPurchasedItems(id, { search, startDate, endDate, limit });
  }

  @Post()
  async createCustomer(@Body() body: any) {
    return this.customersService.create(body);
  }

  @Put(':id')
  async updateCustomer(@Param('id') id: string, @Body() body: any) {
    return this.customersService.update(id, body);
  }

  @Post(':id/payments')
  async recordPayment(@Param('id') id: string, @Body() body: any) {
    return this.customersService.recordPayment(id, body);
  }

  @Delete(':id')
  async deleteCustomer(@Param('id') id: string) {
    return this.customersService.delete(id);
  }
}


