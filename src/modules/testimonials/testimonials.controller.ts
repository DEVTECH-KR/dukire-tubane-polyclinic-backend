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

import { TestimonialsService } from './testimonials.service';
import { Testimonial } from './entities/testimonial.entity';
import { TestimonialFilterDto } from './dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { Public } from '@common/decorators/public.decorator';
import { Permissions } from '@common/decorators/permissions.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { Permission, AuditAction } from '@shared/enums';
import { PaginatedResult } from '@shared/dto/pagination.dto';
import { AuditService } from '@modules/audit/audit.service';
import { User } from '@modules/auth/entities/user.entity';

@ApiTags('Testimonials')
@Controller('testimonials')
export class TestimonialsController {
  constructor(private readonly service: TestimonialsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all testimonials (public)' })
  async findAllPublic(): Promise<Testimonial[]> {
    return this.service.findAllActive() as Promise<Testimonial[]>;
  }

  @Get('featured')
  @Public()
  @ApiOperation({ summary: 'Get featured testimonials' })
  async findFeatured(@Query('limit') limit?: number): Promise<Testimonial[]> {
    return this.service.findFeatured(limit || 6);
  }

  @Get('stats')
  @Public()
  @ApiOperation({ summary: 'Get testimonial statistics' })
  async getStats() {
    return this.service.getStats();
  }
}

@ApiTags('Testimonials')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/testimonials')
export class AdminTestimonialsController {
  constructor(
    private readonly service: TestimonialsService,
    private readonly auditService: AuditService,
  ) {}

  @Get()
  @Permissions(Permission.TESTIMONIALS_VIEW)
  @ApiOperation({ summary: 'Get all testimonials (admin)' })
  async findAll(@Query() filters: TestimonialFilterDto): Promise<PaginatedResult<Testimonial>> {
    return this.service.findAllWithFilters(filters);
  }

  @Get('stats')
  @Permissions(Permission.TESTIMONIALS_VIEW)
  @ApiOperation({ summary: 'Get testimonial statistics (admin)' })
  async getAdminStats() {
    return this.service.getAdminStats();
  }

  @Get(':id')
  @Permissions(Permission.TESTIMONIALS_VIEW)
  @ApiOperation({ summary: 'Get testimonial by ID' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<Testimonial> {
    return this.service.findById(id);
  }

  @Post()
  @Permissions(Permission.TESTIMONIALS_CREATE)
  @ApiOperation({ summary: 'Create testimonial' })
  async create(
    @Body() data: Partial<Testimonial>,
    @CurrentUser() user: User,
  ): Promise<Testimonial> {
    const testimonial = await this.service.create(data);
    await this.auditService.log({
      user,
      action: AuditAction.CREATE,
      resource: 'testimonials',
      resourceId: testimonial.id,
      details: { author: testimonial.name, rating: testimonial.rating },
    });
    return testimonial;
  }

  @Put(':id')
  @Permissions(Permission.TESTIMONIALS_EDIT)
  @ApiOperation({ summary: 'Update testimonial' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: Partial<Testimonial>,
    @CurrentUser() user: User,
  ): Promise<Testimonial> {
    const testimonial = await this.service.update(id, data);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'testimonials',
      resourceId: testimonial.id,
      details: { author: testimonial.name, changedFields: Object.keys(data) },
    });
    return testimonial;
  }

  @Delete(':id')
  @Permissions(Permission.TESTIMONIALS_DELETE)
  @ApiOperation({ summary: 'Delete testimonial' })
  async delete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<{ message: string }> {
    const testimonial = await this.service.findById(id);
    await this.service.delete(id);
    await this.auditService.log({
      user,
      action: AuditAction.DELETE,
      resource: 'testimonials',
      resourceId: id,
      details: { author: testimonial.name },
    });
    return { message: 'Témoignage supprimé avec succès' };
  }

  @Post(':id/toggle-active')
  @Permissions(Permission.TESTIMONIALS_EDIT)
  @ApiOperation({ summary: 'Toggle testimonial active status' })
  async toggleActive(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<Testimonial> {
    const testimonial = await this.service.toggleActive(id);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'testimonials',
      resourceId: testimonial.id,
      details: { author: testimonial.name, isActive: testimonial.isActive },
    });
    return testimonial;
  }

  @Post(':id/toggle-featured')
  @Permissions(Permission.TESTIMONIALS_EDIT)
  @ApiOperation({ summary: 'Toggle testimonial featured status' })
  async toggleFeatured(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<Testimonial> {
    const testimonial = await this.service.toggleFeatured(id);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'testimonials',
      resourceId: testimonial.id,
      details: { author: testimonial.name, isFeatured: testimonial.isFeatured },
    });
    return testimonial;
  }
}
