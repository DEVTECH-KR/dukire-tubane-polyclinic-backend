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

import { NewsService } from './news.service';
import { NewsArticle } from './entities/news-article.entity';
import { Announcement } from './entities/announcement.entity';
import { NewsFilterDto, AnnouncementFilterDto } from './dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { Public } from '@common/decorators/public.decorator';
import { Permissions } from '@common/decorators/permissions.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { Permission, NewsCategory, AuditAction } from '@shared/enums';
import { PaginationDto, PaginatedResult } from '@shared/dto/pagination.dto';
import { AuditService } from '@modules/audit/audit.service';
import { User } from '@modules/auth/entities/user.entity';

@ApiTags('News')
@Controller('news')
export class NewsController {
  constructor(private readonly service: NewsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all published articles (public)' })
  async findAllPublic(
    @Query() filters: NewsFilterDto,
  ): Promise<PaginatedResult<NewsArticle>> {
    return this.service.findPublished(filters, {
      category: filters.category,
      tag: filters.tag,
      search: filters.search,
    });
  }

  @Get('featured')
  @Public()
  @ApiOperation({ summary: 'Get featured articles' })
  async findFeatured(@Query('limit') limit?: number): Promise<NewsArticle[]> {
    return this.service.findFeatured(limit || 4);
  }

  @Get('latest')
  @Public()
  @ApiOperation({ summary: 'Get latest articles' })
  async findLatest(@Query('limit') limit?: number): Promise<NewsArticle[]> {
    return this.service.findLatest(limit || 6);
  }

  @Get('category/:category')
  @Public()
  @ApiOperation({ summary: 'Get articles by category' })
  async findByCategory(
    @Param('category') category: NewsCategory,
    @Query() pagination: PaginationDto,
  ): Promise<PaginatedResult<NewsArticle>> {
    return this.service.findByCategory(category, pagination);
  }

  @Get('categories/counts')
  @Public()
  @ApiOperation({ summary: 'Get category counts' })
  async getCategoryCounts() {
    return this.service.getCategoryCounts();
  }

  @Get('tags')
  @Public()
  @ApiOperation({ summary: 'Get all tags' })
  async getAllTags(): Promise<string[]> {
    return this.service.getAllTags();
  }

  @Get(':slug')
  @Public()
  @ApiOperation({ summary: 'Get article by slug' })
  async findBySlug(@Param('slug') slug: string): Promise<NewsArticle> {
    return this.service.findBySlug(slug);
  }

  @Get(':id/related')
  @Public()
  @ApiOperation({ summary: 'Get related articles' })
  async findRelated(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('limit') limit?: number,
  ): Promise<NewsArticle[]> {
    return this.service.findRelated(id, limit || 4);
  }
}

@ApiTags('News')
@Controller('announcements')
export class AnnouncementsController {
  constructor(private readonly service: NewsService) {}

  @Get('active')
  @Public()
  @ApiOperation({ summary: 'Get active announcements' })
  async getActive(): Promise<Announcement[]> {
    return this.service.getActiveAnnouncements();
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get announcement by ID' })
  async getById(@Param('id', ParseUUIDPipe) id: string): Promise<Announcement> {
    return this.service.findAnnouncementById(id);
  }
}

@ApiTags('News')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/news')
export class AdminNewsController {
  constructor(
    private readonly service: NewsService,
    private readonly auditService: AuditService,
  ) {}

  // IMPORTANT: Static routes must come BEFORE dynamic routes (like :id)
  
  @Get('stats')
  @Permissions(Permission.NEWS_VIEW)
  @ApiOperation({ summary: 'Get news statistics (admin)' })
  async getAdminStats() {
    return this.service.getAdminStats();
  }

  @Get()
  @Permissions(Permission.NEWS_VIEW)
  @ApiOperation({ summary: 'Get all articles (admin)' })
  async findAll(@Query() filters: NewsFilterDto): Promise<PaginatedResult<NewsArticle>> {
    return this.service.findAllWithFilters(filters);
  }

  @Get(':id')
  @Permissions(Permission.NEWS_VIEW)
  @ApiOperation({ summary: 'Get article by ID' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<NewsArticle> {
    return this.service.findById(id);
  }

  @Post()
  @Permissions(Permission.NEWS_CREATE)
  @ApiOperation({ summary: 'Create article' })
  async create(
    @Body() data: Partial<NewsArticle>,
    @CurrentUser() user: User,
  ): Promise<NewsArticle> {
    const article = await this.service.create(data);
    await this.auditService.log({
      user,
      action: AuditAction.CREATE,
      resource: 'news',
      resourceId: article.id,
      details: { title: article.titleFr, category: article.category },
    });
    return article;
  }

  @Put(':id')
  @Permissions(Permission.NEWS_EDIT)
  @ApiOperation({ summary: 'Update article' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: Partial<NewsArticle>,
    @CurrentUser() user: User,
  ): Promise<NewsArticle> {
    const article = await this.service.update(id, data);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'news',
      resourceId: article.id,
      details: { title: article.titleFr, changedFields: Object.keys(data) },
    });
    return article;
  }

  @Post(':id/publish')
  @Permissions(Permission.NEWS_EDIT)
  @ApiOperation({ summary: 'Publish article' })
  async publish(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<NewsArticle> {
    const article = await this.service.publish(id);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'news',
      resourceId: article.id,
      details: { title: article.titleFr, action: 'published' },
    });
    return article;
  }

  @Post(':id/unpublish')
  @Permissions(Permission.NEWS_EDIT)
  @ApiOperation({ summary: 'Unpublish article' })
  async unpublish(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<NewsArticle> {
    const article = await this.service.unpublish(id);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'news',
      resourceId: article.id,
      details: { title: article.titleFr, action: 'unpublished' },
    });
    return article;
  }

  @Post(':id/archive')
  @Permissions(Permission.NEWS_EDIT)
  @ApiOperation({ summary: 'Archive article' })
  async archive(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<NewsArticle> {
    const article = await this.service.archive(id);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'news',
      resourceId: article.id,
      details: { title: article.titleFr, action: 'archived' },
    });
    return article;
  }

  @Post(':id/toggle-featured')
  @Permissions(Permission.NEWS_EDIT)
  @ApiOperation({ summary: 'Toggle featured status' })
  async toggleFeatured(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<NewsArticle> {
    const article = await this.service.toggleFeatured(id);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'news',
      resourceId: article.id,
      details: { title: article.titleFr, featured: article.featured },
    });
    return article;
  }

  @Delete(':id')
  @Permissions(Permission.NEWS_DELETE)
  @ApiOperation({ summary: 'Delete article' })
  async delete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<{ message: string }> {
    const article = await this.service.findById(id);
    await this.service.delete(id);
    await this.auditService.log({
      user,
      action: AuditAction.DELETE,
      resource: 'news',
      resourceId: id,
      details: { title: article.titleFr, category: article.category },
    });
    return { message: 'Article supprimé avec succès' };
  }
}

@ApiTags('News')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/announcements')
export class AdminAnnouncementsController {
  constructor(
    private readonly service: NewsService,
    private readonly auditService: AuditService,
  ) {}

  // IMPORTANT: Static routes must come BEFORE dynamic routes (like :id)

  @Get('stats')
  @Permissions(Permission.NEWS_VIEW)
  @ApiOperation({ summary: 'Get announcement statistics (admin)' })
  async getStats() {
    return this.service.getAnnouncementStats();
  }

  @Get()
  @Permissions(Permission.NEWS_VIEW)
  @ApiOperation({ summary: 'Get all announcements (admin)' })
  async findAll(@Query() filters: AnnouncementFilterDto): Promise<PaginatedResult<Announcement>> {
    return this.service.findAllAnnouncementsWithFilters(filters);
  }

  @Get(':id')
  @Permissions(Permission.NEWS_VIEW)
  @ApiOperation({ summary: 'Get announcement by ID' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<Announcement> {
    return this.service.findAnnouncementById(id);
  }

  @Post()
  @Permissions(Permission.NEWS_CREATE)
  @ApiOperation({ summary: 'Create announcement' })
  async create(
    @Body() data: Partial<Announcement>,
    @CurrentUser() user: User,
  ): Promise<Announcement> {
    const announcement = await this.service.createAnnouncement(data);
    await this.auditService.log({
      user,
      action: AuditAction.CREATE,
      resource: 'announcements',
      resourceId: announcement.id,
      details: { title: announcement.titleFr, type: announcement.type },
    });
    return announcement;
  }

  @Put(':id')
  @Permissions(Permission.NEWS_EDIT)
  @ApiOperation({ summary: 'Update announcement' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: Partial<Announcement>,
    @CurrentUser() user: User,
  ): Promise<Announcement> {
    const announcement = await this.service.updateAnnouncement(id, data);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'announcements',
      resourceId: announcement.id,
      details: { title: announcement.titleFr, changedFields: Object.keys(data) },
    });
    return announcement;
  }

  @Post(':id/toggle-active')
  @Permissions(Permission.NEWS_EDIT)
  @ApiOperation({ summary: 'Toggle announcement active status' })
  async toggleActive(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<Announcement> {
    const announcement = await this.service.toggleAnnouncementActive(id);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'announcements',
      resourceId: announcement.id,
      details: { title: announcement.titleFr, active: announcement.active },
    });
    return announcement;
  }

  @Delete(':id')
  @Permissions(Permission.NEWS_DELETE)
  @ApiOperation({ summary: 'Delete announcement' })
  async delete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<{ message: string }> {
    const announcement = await this.service.findAnnouncementById(id);
    await this.service.deleteAnnouncement(id);
    await this.auditService.log({
      user,
      action: AuditAction.DELETE,
      resource: 'announcements',
      resourceId: id,
      details: { title: announcement.titleFr, type: announcement.type },
    });
    return { message: 'Annonce supprimée avec succès' };
  }
}
