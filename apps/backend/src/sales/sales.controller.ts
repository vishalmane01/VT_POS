import { Controller, Post, Get, Put, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { SalesService } from './sales.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CheckoutInput } from '@hardware-pos/validation';

@Controller('sales')
@UseGuards(JwtAuthGuard)
export class SalesController {
  constructor(private readonly salesService: SalesService) { }

  @Post()
  async createSale(@Body() body: CheckoutInput, @Request() req: any) {
    return this.salesService.createSale(body, req.user.id);
  }

  @Get()
  async getSales(@Query('limit') limit?: string) {
    return this.salesService.findAll(limit ? parseInt(limit, 10) : 20);
  }

  @Get(':id')
  async getSaleById(@Param('id') id: string) {
    return this.salesService.findOne(id);
  }

  @Put(':id')
  async updateSale(@Param('id') id: string, @Body() body: CheckoutInput, @Request() req: any) {
    return this.salesService.updateSale(id, body, req.user.id);
  }
}
