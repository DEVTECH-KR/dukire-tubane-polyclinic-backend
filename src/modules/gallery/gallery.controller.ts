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

import { GalleryService } from './gallery.service';
import { GalleryItem } from './entities/gallery-item.entity';
import { GalleryFilterDto } from './dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { Public } from '@common/decorators/public.decorator';
import { Permissions } from '@common/decorators/permissions.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { Permission, GalleryCategory, AuditAction } from '@shared/enums';
import { PaginatedResult } from '@shared/dto/pagination.dto';
import { AuditService } from '@modules/audit/audit.service';
import { User } from '@modules/auth/entities/user.entity';

@ApiTags('Gallery')
@Controller('gallery')
export class GalleryController {
  constructor(private readonly service: GalleryService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all gallery items (public)' })
  async findAllPublic(@Query('category') category?: GalleryCategory): Promise<GalleryItem[]> {
    if (category) {
      return this.service.findByCategory(category);
    }
    return this.service.findAllActive() as Promise<GalleryItem[]>;
  }

  @Get('categories')
  @Public()
  @ApiOperation({ summary: 'Get gallery categories' })
  async getCategories() {
    return this.service.getCategories();
  }
}

@ApiTags('Gallery')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/gallery')
export class AdminGalleryController {
  constructor(
    private readonly service: GalleryService,
    private readonly auditService: AuditService,
  ) {}

  @Get()
  @Permissions(Permission.GALLERY_VIEW)
  @ApiOperation({ summary: 'Get all gallery items (admin)' })
  async findAll(@Query() filters: GalleryFilterDto): Promise<PaginatedResult<GalleryItem>> {
    return this.service.findAllWithFilters(filters);
  }

  @Get('stats')
  @Permissions(Permission.GALLERY_VIEW)
  @ApiOperation({ summary: 'Get gallery statistics' })
  async getAdminStats() {
    return this.service.getAdminStats();
  }

  @Get(':id')
  @Permissions(Permission.GALLERY_VIEW)
  @ApiOperation({ summary: 'Get gallery item by ID' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<GalleryItem> {
    return this.service.findById(id);
  }

  @Post()
  @Permissions(Permission.GALLERY_CREATE)
  @ApiOperation({ summary: 'Create gallery item' })
  async create(
    @Body() data: Partial<GalleryItem>,
    @CurrentUser() user: User,
  ): Promise<GalleryItem> {
    const item = await this.service.create(data);
    await this.auditService.log({
      user,
      action: AuditAction.CREATE,
      resource: 'gallery',
      resourceId: item.id,
      details: { title: item.titleFr, category: item.category },
    });
    return item;
  }

  @Put(':id')
  @Permissions(Permission.GALLERY_EDIT)
  @ApiOperation({ summary: 'Update gallery item' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: Partial<GalleryItem>,
    @CurrentUser() user: User,
  ): Promise<GalleryItem> {
    const item = await this.service.update(id, data);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'gallery',
      resourceId: item.id,
      details: { title: item.titleFr, changedFields: Object.keys(data) },
    });
    return item;
  }

  @Delete(':id')
  @Permissions(Permission.GALLERY_DELETE)
  @ApiOperation({ summary: 'Delete gallery item' })
  async delete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<{ message: string }> {
    const item = await this.service.findById(id);
    await this.service.delete(id);
    await this.auditService.log({
      user,
      action: AuditAction.DELETE,
      resource: 'gallery',
      resourceId: id,
      details: { title: item.titleFr, category: item.category },
    });
    return { message: 'Image supprimée avec succès' };
  }

  @Post(':id/toggle-active')
  @Permissions(Permission.GALLERY_EDIT)
  @ApiOperation({ summary: 'Toggle gallery item active status' })
  async toggleActive(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<GalleryItem> {
    const item = await this.service.toggleActive(id);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'gallery',
      resourceId: item.id,
      details: { title: item.titleFr, isActive: item.isActive },
    });
    return item;
  }
}
