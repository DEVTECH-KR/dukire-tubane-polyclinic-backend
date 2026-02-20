import {
  Controller,
  Get,
  Query,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

import { AuditService } from './audit.service';
import { AuditLog } from './entities/audit-log.entity';
import { AuditFilterDto } from './dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { Permissions } from '@common/decorators/permissions.decorator';
import { Permission, AuditAction } from '@shared/enums';
import { PaginationDto, PaginatedResult } from '@shared/dto/pagination.dto';

@ApiTags('Audit')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/audit-logs')
export class AuditController {
  constructor(private readonly service: AuditService) {}

  @Get()
  @Permissions(Permission.SYSTEM_VIEW)
  @ApiOperation({ summary: 'Get all audit logs with filters' })
  async findAll(@Query() filterDto: AuditFilterDto): Promise<PaginatedResult<AuditLog>> {
    return this.service.findAll(
      { page: filterDto.page, pageSize: filterDto.pageSize, skip: filterDto.skip, take: filterDto.take } as PaginationDto,
      {
        action: filterDto.action,
        resource: filterDto.resource,
        userId: filterDto.userId,
        search: filterDto.search,
        startDate: filterDto.startDate ? new Date(filterDto.startDate) : undefined,
        endDate: filterDto.endDate ? new Date(filterDto.endDate) : undefined,
      },
    );
  }

  @Get('stats')
  @Permissions(Permission.SYSTEM_VIEW)
  @ApiOperation({ summary: 'Get audit statistics' })
  @ApiQuery({ name: 'days', required: false, type: Number, description: 'Number of days to look back' })
  async getStats(@Query('days') daysBack?: string) {
    const days = daysBack ? parseInt(daysBack, 10) : 30;
    return this.service.getStats(isNaN(days) ? 30 : days);
  }

  @Get('resource/:resource/:resourceId')
  @Permissions(Permission.SYSTEM_VIEW)
  @ApiOperation({ summary: 'Get logs for specific resource' })
  async findByResource(
    @Param('resource') resource: string,
    @Param('resourceId', ParseUUIDPipe) resourceId: string,
    @Query() pagination: PaginationDto,
  ): Promise<PaginatedResult<AuditLog>> {
    return this.service.findByResource(resource, resourceId, pagination);
  }

  @Get('user/:userId')
  @Permissions(Permission.SYSTEM_VIEW)
  @ApiOperation({ summary: 'Get logs for specific user' })
  async findByUser(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query() pagination: PaginationDto,
  ): Promise<PaginatedResult<AuditLog>> {
    return this.service.findByUser(userId, pagination);
  }
}
