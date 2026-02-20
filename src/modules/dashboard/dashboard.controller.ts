import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { Permissions } from '@common/decorators/permissions.decorator';
import { Permission } from '@shared/enums';

/**
 * Dashboard Controller
 * Provides unified dashboard endpoints for the admin panel
 */
@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('admin/dashboard')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  /**
   * Get all dashboard statistics
   * Aggregates stats from all modules in a single call
   */
  @Get('stats')
  @Permissions(Permission.DASHBOARD_VIEW)
  @ApiOperation({ summary: 'Get aggregated dashboard statistics' })
  async getStats() {
    return this.dashboardService.getStats();
  }

  /**
   * Get recent activities from audit logs
   */
  @Get('activities')
  @Permissions(Permission.DASHBOARD_VIEW)
  @ApiOperation({ summary: 'Get recent activities for dashboard' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of activities to return (default: 10)' })
  async getRecentActivities(@Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit, 10) : 10;
    return this.dashboardService.getRecentActivities(Math.min(limitNum, 50));
  }

  /**
   * Get full dashboard data (stats + activities)
   */
  @Get()
  @Permissions(Permission.DASHBOARD_VIEW)
  @ApiOperation({ summary: 'Get full dashboard data' })
  async getDashboard() {
    const [stats, recentActivities] = await Promise.all([
      this.dashboardService.getStats(),
      this.dashboardService.getRecentActivities(10),
    ]);

    return {
      stats,
      recentActivities,
    };
  }

  /**
   * Get appointment chart data
   */
  @Get('charts/appointments')
  @Permissions(Permission.DASHBOARD_VIEW)
  @ApiOperation({ summary: 'Get appointment chart data' })
  @ApiQuery({ name: 'days', required: false, type: Number, description: 'Number of days to include (default: 30)' })
  async getAppointmentChart(@Query('days') days?: string) {
    const daysNum = days ? parseInt(days, 10) : 30;
    return this.dashboardService.getAppointmentChartData(Math.min(daysNum, 90));
  }

  /**
   * Get activity chart data
   */
  @Get('charts/activity')
  @Permissions(Permission.DASHBOARD_VIEW)
  @ApiOperation({ summary: 'Get activity chart data' })
  @ApiQuery({ name: 'days', required: false, type: Number, description: 'Number of days to include (default: 7)' })
  async getActivityChart(@Query('days') days?: string) {
    const daysNum = days ? parseInt(days, 10) : 7;
    return this.dashboardService.getActivityChartData(Math.min(daysNum, 30));
  }
}
