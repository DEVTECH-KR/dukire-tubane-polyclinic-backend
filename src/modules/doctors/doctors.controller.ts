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

import { DoctorsService } from './doctors.service';
import { Doctor } from './entities/doctor.entity';
import { DoctorFilterDto } from './dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { Public } from '@common/decorators/public.decorator';
import { Permissions } from '@common/decorators/permissions.decorator';
import { Permission } from '@shared/enums';
import { PaginatedResult } from '@shared/dto/pagination.dto';

@ApiTags('Staff')
@Controller('staff')
export class DoctorsController {
  constructor(private readonly service: DoctorsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all doctors (public)' })
  async findAllPublic(@Query('department') department?: string): Promise<Doctor[]> {
    if (department) {
      return this.service.findByDepartment(department);
    }
    return this.service.findAllActive() as Promise<Doctor[]>;
  }

  @Get('featured')
  @Public()
  @ApiOperation({ summary: 'Get featured doctors' })
  async findFeatured(@Query('limit') limit?: number): Promise<Doctor[]> {
    return this.service.findFeatured(limit || 6);
  }

  @Get('search')
  @Public()
  @ApiOperation({ summary: 'Search doctors' })
  async search(@Query('q') query: string): Promise<Doctor[]> {
    return this.service.search(query || '');
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get doctor by ID' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<Doctor> {
    return this.service.findById(id);
  }
}

@ApiTags('Staff')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/doctors')
export class AdminDoctorsController {
  constructor(private readonly service: DoctorsService) {}

  @Get()
  @Permissions(Permission.DOCTORS_VIEW)
  @ApiOperation({ summary: 'Get all doctors (admin)' })
  async findAll(@Query() filters: DoctorFilterDto): Promise<PaginatedResult<Doctor>> {
    return this.service.findAllWithFilters(filters);
  }

  @Get('stats')
  @Permissions(Permission.DOCTORS_VIEW)
  @ApiOperation({ summary: 'Get doctor statistics (admin)' })
  async getAdminStats() {
    return this.service.getAdminStats();
  }

  @Get(':id')
  @Permissions(Permission.DOCTORS_VIEW)
  @ApiOperation({ summary: 'Get doctor by ID (admin)' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<Doctor> {
    return this.service.findById(id);
  }

  @Post()
  @Permissions(Permission.DOCTORS_CREATE)
  @ApiOperation({ summary: 'Create doctor' })
  async create(@Body() data: Partial<Doctor>): Promise<Doctor> {
    return this.service.create(data);
  }

  @Put(':id')
  @Permissions(Permission.DOCTORS_EDIT)
  @ApiOperation({ summary: 'Update doctor' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: Partial<Doctor>,
  ): Promise<Doctor> {
    return this.service.update(id, data);
  }

  @Delete(':id')
  @Permissions(Permission.DOCTORS_DELETE)
  @ApiOperation({ summary: 'Delete doctor' })
  async delete(@Param('id', ParseUUIDPipe) id: string): Promise<{ message: string }> {
    await this.service.delete(id);
    return { message: 'Médecin supprimé avec succès' };
  }

  @Post(':id/toggle-active')
  @Permissions(Permission.DOCTORS_EDIT)
  @ApiOperation({ summary: 'Toggle doctor active status' })
  async toggleActive(@Param('id', ParseUUIDPipe) id: string): Promise<Doctor> {
    return this.service.toggleActive(id);
  }

  @Post(':id/toggle-available')
  @Permissions(Permission.DOCTORS_EDIT)
  @ApiOperation({ summary: 'Toggle doctor availability status' })
  async toggleAvailable(@Param('id', ParseUUIDPipe) id: string): Promise<Doctor> {
    return this.service.toggleAvailable(id);
  }
}
