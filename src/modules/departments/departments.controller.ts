import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

import { DepartmentsService } from './departments.service';
import { Department } from './entities/department.entity';
import { DepartmentFilterDto } from './dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { Public } from '@common/decorators/public.decorator';
import { Permissions } from '@common/decorators/permissions.decorator';
import { Permission } from '@shared/enums';
import { PaginatedResult } from '@shared/dto/pagination.dto';

@ApiTags('Departments')
@Controller('departments')
export class DepartmentsController {
  constructor(private readonly service: DepartmentsService) {}

  // ==================== Public Routes ====================

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all departments (public)' })
  async findAllPublic(): Promise<Department[]> {
    return this.service.findAllActive() as Promise<Department[]>;
  }

  @Get('featured')
  @Public()
  @ApiOperation({ summary: 'Get featured departments' })
  async findFeatured(@Query('limit') limit?: number): Promise<Department[]> {
    return this.service.findFeatured(limit || 6);
  }

  @Get('stats')
  @Public()
  @ApiOperation({ summary: 'Get department statistics' })
  async getStats(): Promise<{ specialists: number; procedures: number }> {
    return this.service.getStats();
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get department by ID' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<Department> {
    return this.service.findById(id);
  }
}

@ApiTags('Departments')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/departments')
export class AdminDepartmentsController {
  constructor(private readonly service: DepartmentsService) {}

  @Get()
  @Permissions(Permission.DOCTORS_VIEW)
  @ApiOperation({ summary: 'Get all departments (admin)' })
  async findAll(@Query() filters: DepartmentFilterDto): Promise<PaginatedResult<Department>> {
    return this.service.findAllWithFilters(filters);
  }

  @Get(':id')
  @Permissions(Permission.DOCTORS_VIEW)
  @ApiOperation({ summary: 'Get department by ID' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<Department> {
    return this.service.findById(id);
  }

  @Post()
  @Permissions(Permission.DOCTORS_CREATE)
  @ApiOperation({ summary: 'Create department' })
  async create(@Body() data: Partial<Department>): Promise<Department> {
    return this.service.create(data);
  }

  @Put(':id')
  @Permissions(Permission.DOCTORS_EDIT)
  @ApiOperation({ summary: 'Update department' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: Partial<Department>,
  ): Promise<Department> {
    return this.service.update(id, data);
  }

  @Delete(':id')
  @Permissions(Permission.DOCTORS_DELETE)
  @ApiOperation({ summary: 'Delete department' })
  async delete(@Param('id', ParseUUIDPipe) id: string): Promise<{ message: string }> {
    await this.service.delete(id);
    return { message: 'Département supprimé avec succès' };
  }

  @Post(':id/toggle-active')
  @Permissions(Permission.DOCTORS_EDIT)
  @ApiOperation({ summary: 'Toggle department active status' })
  async toggleActive(@Param('id', ParseUUIDPipe) id: string): Promise<Department> {
    return this.service.toggleActive(id);
  }

  @Post(':id/toggle-featured')
  @Permissions(Permission.DOCTORS_EDIT)
  @ApiOperation({ summary: 'Toggle department featured status' })
  async toggleFeatured(@Param('id', ParseUUIDPipe) id: string): Promise<Department> {
    return this.service.toggleFeatured(id);
  }
}
