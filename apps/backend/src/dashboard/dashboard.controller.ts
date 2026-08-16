import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  async getStats(@Query('date') date?: string) {
    return this.dashboardService.getStats(date);
  }

  @Post('sync-cloud')
  async syncCloudData() {
    return this.dashboardService.syncCloudData();
  }
}
