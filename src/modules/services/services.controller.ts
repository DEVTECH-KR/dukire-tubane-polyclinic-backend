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
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

import { ServicesService } from './services.service';
import { Service } from './entities/service.entity';
import { ServiceFilterDto } from './dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { Public } from '@common/decorators/public.decorator';
import { Permissions } from '@common/decorators/permissions.decorator';
import { Permission, ServiceCategory } from '@shared/enums';
import { PaginatedResult } from '@shared/dto/pagination.dto';

@ApiTags('Services')
@Controller('services')
export class ServicesController {
  constructor(private readonly service: ServicesService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all services (public)' })
  async findAllPublic(@Query('category') category?: ServiceCategory): Promise<Service[]> {
    if (category) {
      return this.service.findByCategory(category);
    }
    return this.service.findAllActive() as Promise<Service[]>;
  }

  @Get('featured')
  @Public()
  @ApiOperation({ summary: 'Get featured services' })
  async findFeatured(@Query('limit') limit?: number): Promise<Service[]> {
    return this.service.findFeatured(limit || 6);
  }

  @Get('stats')
  @Public()
  @ApiOperation({ summary: 'Get service statistics' })
  async getStats() {
    return this.service.getStats();
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get service by ID' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<Service> {
    return this.service.findById(id);
  }
}

@ApiTags('Services')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/services')
export class AdminServicesController {
  constructor(private readonly service: ServicesService) {}

  @Get()
  @Permissions(Permission.DOCTORS_VIEW)
  @ApiOperation({ summary: 'Get all services (admin)' })
  async findAll(@Query() filters: ServiceFilterDto): Promise<PaginatedResult<Service>> {
    return this.service.findAllWithFilters(filters);
  }

  @Get('stats')
  @Permissions(Permission.DOCTORS_VIEW)
  @ApiOperation({ summary: 'Get admin statistics' })
  async getAdminStats() {
    return this.service.getAdminStats();
  }

  @Get(':id')
  @Permissions(Permission.DOCTORS_VIEW)
  @ApiOperation({ summary: 'Get service by ID' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<Service> {
    return this.service.findById(id);
  }

  @Post()
  @Permissions(Permission.DOCTORS_CREATE)
  @ApiOperation({ summary: 'Create service' })
  async create(@Body() data: Partial<Service>): Promise<Service> {
    return this.service.create(data);
  }

  @Put(':id')
  @Permissions(Permission.DOCTORS_EDIT)
  @ApiOperation({ summary: 'Update service' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: Partial<Service>,
  ): Promise<Service> {
    return this.service.update(id, data);
  }

  @Delete(':id')
  @Permissions(Permission.DOCTORS_DELETE)
  @ApiOperation({ summary: 'Delete service' })
  async delete(@Param('id', ParseUUIDPipe) id: string): Promise<{ message: string }> {
    await this.service.delete(id);
    return { message: 'Service supprimé avec succès' };
  }

  @Post(':id/toggle-active')
  @Permissions(Permission.DOCTORS_EDIT)
  @ApiOperation({ summary: 'Toggle service active status' })
  async toggleActive(@Param('id', ParseUUIDPipe) id: string): Promise<Service> {
    return this.service.toggleActive(id);
  }

  @Post(':id/toggle-featured')
  @Permissions(Permission.DOCTORS_EDIT)
  @ApiOperation({ summary: 'Toggle service featured status' })
  async toggleFeatured(@Param('id', ParseUUIDPipe) id: string): Promise<Service> {
    const service = await this.service.findById(id);
    return this.service.update(id, { isFeatured: !service.isFeatured });
  }
}
