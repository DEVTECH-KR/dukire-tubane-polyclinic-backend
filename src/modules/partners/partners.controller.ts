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
import { Throttle } from '@nestjs/throttler';

import { PartnersService } from './partners.service';
import { Partner } from './entities/partner.entity';
import { PartnershipApplication } from './entities/partnership-application.entity';
import {
  AdminPartnerFilterDto,
  AdminPartnershipRequestFilterDto,
  CreatePartnerDto,
  UpdateApplicationStatusDto,
  SubmitPartnershipApplicationDto,
  ActivatePartnerDto,
} from './dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { Public } from '@common/decorators/public.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { Permissions } from '@common/decorators/permissions.decorator';
import { Permission, PartnerCategory, AuditAction } from '@shared/enums';
import { PaginatedResult } from '@shared/dto/pagination.dto';
import { User } from '@modules/auth/entities/user.entity';
import { AuditService } from '@modules/audit/audit.service';

@ApiTags('Partners')
@Controller('partners')
export class PartnersController {
  constructor(private readonly service: PartnersService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all partners (public)' })
  async findAllPublic(
    @Query('category') category?: PartnerCategory,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ): Promise<{ partners: Partner[]; total: number; page: number; pageSize: number }> {
    const pageNum = page ? parseInt(page, 10) : 1;
    const pageSizeNum = pageSize ? parseInt(pageSize, 10) : 50;
    
    let partners: Partner[];
    
    if (category) {
      partners = await this.service.findByCategory(category);
    } else {
      partners = await this.service.findAllActive() as Partner[];
    }
    
    // Apply pagination
    const start = (pageNum - 1) * pageSizeNum;
    const paginatedPartners = partners.slice(start, start + pageSizeNum);
    
    return {
      partners: paginatedPartners,
      total: partners.length,
      page: pageNum,
      pageSize: pageSizeNum,
    };
  }

  @Get('featured')
  @Public()
  @ApiOperation({ summary: 'Get featured partners' })
  async findFeatured(@Query('limit') limit?: number): Promise<Partner[]> {
    return this.service.findFeatured(limit || 6);
  }

  @Get('categories/counts')
  @Public()
  @ApiOperation({ summary: 'Get category counts' })
  async getCategoryCounts() {
    return this.service.getCategoryCounts();
  }

  @Get('benefits')
  @Public()
  @ApiOperation({ summary: 'Get partnership benefits' })
  async getBenefits() {
    return this.service.getPartnershipBenefits();
  }

  @Get(':slug')
  @Public()
  @ApiOperation({ summary: 'Get partner by slug' })
  async findBySlug(@Param('slug') slug: string): Promise<Partner> {
    return this.service.findBySlug(slug);
  }

  @Post('apply')
  @Public()
  @Throttle({ default: { limit: 2, ttl: 86400000 } }) // 2 per day
  @ApiOperation({ summary: 'Submit partnership application (public)' })
  async apply(@Body() data: SubmitPartnershipApplicationDto): Promise<PartnershipApplication> {
    return this.service.submitApplication(data);
  }
}

@ApiTags('Partners')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/partners')
export class AdminPartnersController {
  constructor(
    private readonly service: PartnersService,
    private readonly auditService: AuditService,
  ) {}

  // IMPORTANT: Static routes must come BEFORE dynamic routes (like :id)

  @Get('stats')
  @Permissions(Permission.PARTNERS_VIEW)
  @ApiOperation({ summary: 'Get partner statistics (admin)' })
  async getStats() {
    return this.service.getPartnerStats();
  }

  @Get()
  @Permissions(Permission.PARTNERS_VIEW)
  @ApiOperation({ summary: 'Get all partners (admin)' })
  async findAll(@Query() filters: AdminPartnerFilterDto): Promise<PaginatedResult<Partner>> {
    return this.service.findAllWithFilters(
      { page: filters.page, pageSize: filters.pageSize, skip: filters.skip, take: filters.take } as any,
      {
        search: filters.search,
        category: filters.category,
        tier: filters.tier,
        isActive: filters.isActive !== undefined ? filters.isActive === 'true' : undefined,
        featured: filters.featured !== undefined ? filters.featured === 'true' : undefined,
      },
    );
  }

  @Get(':id')
  @Permissions(Permission.PARTNERS_VIEW)
  @ApiOperation({ summary: 'Get partner by ID' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<Partner> {
    return this.service.findById(id);
  }

  @Post()
  @Permissions(Permission.PARTNERS_CREATE)
  @ApiOperation({ summary: 'Create partner' })
  async create(
    @Body() data: CreatePartnerDto,
    @CurrentUser() user: User,
  ): Promise<Partner> {
    const partner = await this.service.create(data);
    await this.auditService.log({
      user,
      action: AuditAction.CREATE,
      resource: 'partners',
      resourceId: partner.id,
      details: { name: partner.name, category: partner.category },
    });
    return partner;
  }

  @Put(':id')
  @Permissions(Permission.PARTNERS_EDIT)
  @ApiOperation({ summary: 'Update partner' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: CreatePartnerDto,
    @CurrentUser() user: User,
  ): Promise<Partner> {
    const partner = await this.service.update(id, data);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'partners',
      resourceId: partner.id,
      details: { name: partner.name, changedFields: Object.keys(data) },
    });
    return partner;
  }

  @Post(':id/toggle-active')
  @Permissions(Permission.PARTNERS_EDIT)
  @ApiOperation({ summary: 'Toggle partner active status' })
  async toggleActive(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<Partner> {
    const partner = await this.service.toggleActive(id);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'partners',
      resourceId: partner.id,
      details: { name: partner.name, active: partner.isActive },
    });
    return partner;
  }

  @Post(':id/toggle-featured')
  @Permissions(Permission.PARTNERS_EDIT)
  @ApiOperation({ summary: 'Toggle partner featured status' })
  async toggleFeatured(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<Partner> {
    const partner = await this.service.toggleFeatured(id);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'partners',
      resourceId: partner.id,
      details: { name: partner.name, featured: partner.featured },
    });
    return partner;
  }

  @Delete(':id')
  @Permissions(Permission.PARTNERS_DELETE)
  @ApiOperation({ summary: 'Delete partner' })
  async delete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<{ message: string }> {
    const partner = await this.service.findById(id);
    await this.service.delete(id);
    await this.auditService.log({
      user,
      action: AuditAction.DELETE,
      resource: 'partners',
      resourceId: id,
      details: { name: partner.name, category: partner.category },
    });
    return { message: 'Partenaire supprimé avec succès' };
  }
}

@ApiTags('Partners')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/partnership-requests')
export class AdminPartnershipRequestsController {
  constructor(
    private readonly service: PartnersService,
    private readonly auditService: AuditService,
  ) {}

  @Get()
  @Permissions(Permission.PARTNERS_VIEW)
  @ApiOperation({ summary: 'Get all partnership applications' })
  async findAll(
    @Query() filters: AdminPartnershipRequestFilterDto,
  ): Promise<PaginatedResult<PartnershipApplication>> {
    return this.service.findAllApplications(
      { page: filters.page, pageSize: filters.pageSize, skip: filters.skip, take: filters.take } as any,
      filters.status,
    );
  }

  @Get('stats')
  @Permissions(Permission.PARTNERS_VIEW)
  @ApiOperation({ summary: 'Get application statistics' })
  async getStats() {
    return this.service.getApplicationStats();
  }

  @Get(':id')
  @Permissions(Permission.PARTNERS_VIEW)
  @ApiOperation({ summary: 'Get application by ID' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<PartnershipApplication> {
    return this.service.findApplicationById(id);
  }

  @Put(':id/status')
  @Permissions(Permission.PARTNERS_EDIT)
  @ApiOperation({ summary: 'Update application status' })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateApplicationStatusDto,
    @CurrentUser() user: User,
  ): Promise<PartnershipApplication> {
    const application = await this.service.updateApplicationStatus(
      id,
      body.status,
      body.notes || '',
      user.id,
      body.rejectionReason,
      body.rejectionFeedback,
    );
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'partnership-requests',
      resourceId: application.id,
      details: { organization: application.organizationName, status: body.status },
    });
    return application;
  }

  @Post(':id/activate')
  @Permissions(Permission.PARTNERS_CREATE)
  @ApiOperation({ summary: 'Activate approved application into a Partner' })
  async activatePartner(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ActivatePartnerDto,
    @CurrentUser() user: User,
  ): Promise<{ partner: any; application: PartnershipApplication }> {
    const result = await this.service.activatePartner(id, body, user.id);
    await this.auditService.log({
      user,
      action: AuditAction.CREATE,
      resource: 'partners',
      resourceId: result.partner.id,
      details: { name: result.partner.name, fromApplication: id },
    });
    return result;
  }
}
