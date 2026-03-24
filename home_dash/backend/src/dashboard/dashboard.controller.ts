import { Controller, Get, UseGuards } from '@nestjs/common';
import { LocalOrJwtAuthGuard } from '../common/guards/local-or-jwt-auth.guard';
import { DashboardService } from './dashboard.service';

@UseGuards(LocalOrJwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  getOverview() {
    return this.dashboardService.getOverview();
  }
}
