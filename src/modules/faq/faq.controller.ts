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

import { FaqService } from './faq.service';
import { FAQ } from './entities/faq.entity';
import { FAQFilterDto } from './dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { Public } from '@common/decorators/public.decorator';
import { Permissions } from '@common/decorators/permissions.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { Permission, FAQCategory, AuditAction } from '@shared/enums';
import { PaginatedResult } from '@shared/dto/pagination.dto';
import { AuditService } from '@modules/audit/audit.service';
import { User } from '@modules/auth/entities/user.entity';

@ApiTags('FAQ')
@Controller('faq')
export class FaqController {
  constructor(private readonly service: FaqService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all FAQs (public)' })
  async findAllPublic(@Query('category') category?: FAQCategory): Promise<FAQ[]> {
    if (category) {
      return this.service.findByCategory(category);
    }
    return this.service.findAllActive() as Promise<FAQ[]>;
  }

  @Get('categories')
  @Public()
  @ApiOperation({ summary: 'Get FAQ categories' })
  async getCategories() {
    return this.service.getCategories();
  }
}

@ApiTags('FAQ')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/faq')
export class AdminFaqController {
  constructor(
    private readonly service: FaqService,
    private readonly auditService: AuditService,
  ) {}

  @Get()
  @Permissions(Permission.FAQ_VIEW)
  @ApiOperation({ summary: 'Get all FAQs (admin)' })
  async findAll(@Query() filters: FAQFilterDto): Promise<PaginatedResult<FAQ>> {
    return this.service.findAllWithFilters(filters);
  }

  @Get('stats')
  @Permissions(Permission.FAQ_VIEW)
  @ApiOperation({ summary: 'Get FAQ statistics' })
  async getAdminStats() {
    return this.service.getAdminStats();
  }

  @Get(':id')
  @Permissions(Permission.FAQ_VIEW)
  @ApiOperation({ summary: 'Get FAQ by ID' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<FAQ> {
    return this.service.findById(id);
  }

  @Post()
  @Permissions(Permission.FAQ_CREATE)
  @ApiOperation({ summary: 'Create FAQ' })
  async create(
    @Body() data: Partial<FAQ>,
    @CurrentUser() user: User,
  ): Promise<FAQ> {
    const faq = await this.service.create(data);
    await this.auditService.log({
      user,
      action: AuditAction.CREATE,
      resource: 'faq',
      resourceId: faq.id,
      details: { question: faq.questionFr?.substring(0, 50), category: faq.category },
    });
    return faq;
  }

  @Put(':id')
  @Permissions(Permission.FAQ_EDIT)
  @ApiOperation({ summary: 'Update FAQ' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: Partial<FAQ>,
    @CurrentUser() user: User,
  ): Promise<FAQ> {
    const faq = await this.service.update(id, data);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'faq',
      resourceId: faq.id,
      details: { question: faq.questionFr?.substring(0, 50), changedFields: Object.keys(data) },
    });
    return faq;
  }

  @Delete(':id')
  @Permissions(Permission.FAQ_DELETE)
  @ApiOperation({ summary: 'Delete FAQ' })
  async delete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<{ message: string }> {
    const faq = await this.service.findById(id);
    await this.service.delete(id);
    await this.auditService.log({
      user,
      action: AuditAction.DELETE,
      resource: 'faq',
      resourceId: id,
      details: { question: faq.questionFr?.substring(0, 50), category: faq.category },
    });
    return { message: 'FAQ supprimée avec succès' };
  }

  @Post(':id/toggle-active')
  @Permissions(Permission.FAQ_EDIT)
  @ApiOperation({ summary: 'Toggle FAQ active status' })
  async toggleActive(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<FAQ> {
    const faq = await this.service.toggleActive(id);
    await this.auditService.log({
      user,
      action: AuditAction.UPDATE,
      resource: 'faq',
      resourceId: faq.id,
      details: { question: faq.questionFr?.substring(0, 50), isActive: faq.isActive },
    });
    return faq;
  }
}
