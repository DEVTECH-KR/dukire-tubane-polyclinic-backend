import {
  Controller,
  Get,
  Put,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';

import { SettingsService } from './settings.service';
import { Settings } from './entities/settings.entity';
import { UpdateSettingsDto } from './dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { Public } from '@common/decorators/public.decorator';
import { Permissions } from '@common/decorators/permissions.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { Permission, AuditAction } from '@shared/enums';
import { AuditService } from '@modules/audit/audit.service';
import { User } from '@modules/auth/entities/user.entity';

@ApiTags('Settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly service: SettingsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get public settings' })
  async getPublicSettings() {
    return this.service.getPublicSettings();
  }

  @Get('stats')
  @Public()
  @ApiOperation({ summary: 'Get aggregated public stats (departments, doctors, services counts)' })
  @ApiResponse({ status: 200, description: 'Public stats retrieved successfully' })
  async getPublicStats() {
    return this.service.getPublicStats();
  }
}

@ApiTags('Settings')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/settings')
export class AdminSettingsController {
  constructor(
    private readonly service: SettingsService,
    private readonly auditService: AuditService,
  ) {}

  @Get()
  @Permissions(Permission.SETTINGS_VIEW)
  @ApiOperation({ summary: 'Get all settings (admin)' })
  async getSettings(): Promise<Settings> {
    return this.service.getSettings();
  }

  @Put()
  @Permissions(Permission.SETTINGS_EDIT)
  @ApiOperation({ summary: 'Update settings' })
  @ApiResponse({ status: 200, description: 'Settings updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  async updateSettings(
    @Body() data: UpdateSettingsDto,
    @CurrentUser() user: User,
  ): Promise<Settings> {
    const settings = await this.service.updateSettings(data);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'settings',
      resourceId: settings.id,
      details: { changedFields: Object.keys(data) },
    });
    return settings;
  }
}
