import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';

import { BaseCrudService } from '@shared/services/base-crud.service';
import { Partner } from './entities/partner.entity';
import { PartnershipApplication } from './entities/partnership-application.entity';
import { PartnerCategory, PartnershipApplicationStatus, PartnershipTier } from '@shared/enums';
import { PaginationDto, PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';
import { MailService } from '@shared/mail/mail.service';
import { AdminNotificationService } from '../notifications/admin-notification.service';
import { SubmitPartnershipApplicationDto, ActivatePartnerDto } from './dto';
import { generateSlug } from '@common/utils/slug.util';

@Injectable()
export class PartnersService extends BaseCrudService<Partner> {
  private readonly logger = new Logger(PartnersService.name);
  private readonly adminEmail: string;

  constructor(
    @InjectRepository(Partner)
    repository: Repository<Partner>,
    @InjectRepository(PartnershipApplication)
    private readonly applicationRepository: Repository<PartnershipApplication>,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
    private readonly adminNotificationService: AdminNotificationService,
  ) {
    super(repository);
    this.adminEmail = this.configService.get<string>('app.adminEmail', 'dukiretubane@gmail.com');
  }

  /**
   * Find partner by slug
   */
  async findBySlug(slug: string): Promise<Partner> {
    const partner = await this.repository.findOne({
      where: { slug, isActive: true },
    });
    if (!partner) {
      throw new NotFoundException('Partenaire non trouvé');
    }
    return partner;
  }

  /**
   * Find partners by category
   */
  async findByCategory(category: PartnerCategory): Promise<Partner[]> {
    return this.repository.find({
      where: { category, isActive: true },
      order: { tier: 'ASC', order: 'ASC' },
    });
  }

  /**
   * Find featured partners
   */
  async findFeatured(limit: number = 6): Promise<Partner[]> {
    return this.repository.find({
      where: { featured: true, isActive: true },
      order: { tier: 'ASC', order: 'ASC' },
      take: limit,
    });
  }

  /**
   * Get category counts
   */
  async getCategoryCounts(): Promise<{ category: PartnerCategory; count: number }[]> {
    const result = await this.repository
      .createQueryBuilder('p')
      .select('p.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .where('p.is_active = :active', { active: true })
      .groupBy('p.category')
      .getRawMany();

    return result;
  }

  /**
   * Get partnership benefits
   */
  getPartnershipBenefits() {
    return [
      {
        id: '1',
        icon: 'bi-award',
        titleFr: 'Visibilité accrue',
        titleEn: 'Increased Visibility',
        descriptionFr: 'Votre logo et votre organisation seront mis en avant sur notre site web et nos supports de communication.',
        descriptionEn: 'Your logo and organization will be featured on our website and communication materials.',
      },
      {
        id: '2',
        icon: 'bi-people',
        titleFr: 'Réseau professionnel',
        titleEn: 'Professional Network',
        descriptionFr: 'Accédez à un réseau de professionnels de santé et d\'organisations partenaires.',
        descriptionEn: 'Access a network of healthcare professionals and partner organizations.',
      },
      {
        id: '3',
        icon: 'bi-calendar-event',
        titleFr: 'Événements exclusifs',
        titleEn: 'Exclusive Events',
        descriptionFr: 'Participez à nos événements et conférences en tant que partenaire privilégié.',
        descriptionEn: 'Participate in our events and conferences as a privileged partner.',
      },
      {
        id: '4',
        icon: 'bi-graph-up-arrow',
        titleFr: 'Impact communautaire',
        titleEn: 'Community Impact',
        descriptionFr: 'Contribuez directement à l\'amélioration des soins de santé dans notre communauté.',
        descriptionEn: 'Contribute directly to improving healthcare in our community.',
      },
      {
        id: '5',
        icon: 'bi-megaphone',
        titleFr: 'Communication conjointe',
        titleEn: 'Joint Communication',
        descriptionFr: 'Bénéficiez de communiqués de presse et d\'actions marketing conjointes.',
        descriptionEn: 'Benefit from joint press releases and marketing actions.',
      },
      {
        id: '6',
        icon: 'bi-file-earmark-text',
        titleFr: 'Rapports d\'activité',
        titleEn: 'Activity Reports',
        descriptionFr: 'Recevez des rapports réguliers sur l\'impact de votre partenariat.',
        descriptionEn: 'Receive regular reports on the impact of your partnership.',
      },
    ];
  }

  // ==================== Partnership Applications ====================

  /**
   * Generate unique reference number for application
   */
  private async generateUniqueReferenceNumber(): Promise<string> {
    const year = new Date().getFullYear();
    let attempts = 0;
    const maxAttempts = 10;

    while (attempts < maxAttempts) {
      const random = Math.floor(1000 + Math.random() * 9000);
      const referenceNumber = `PDT-${year}-${random}`;

      // Check if reference number already exists
      const existing = await this.applicationRepository.findOne({
        where: { referenceNumber },
      });

      if (!existing) {
        return referenceNumber;
      }

      attempts++;
    }

    // Fallback with timestamp if random fails
    return `PDT-${year}-${Date.now().toString().slice(-6)}`;
  }

  /**
   * Submit partnership application (public)
   * Generates reference number and sends confirmation emails
   */
  async submitApplication(data: SubmitPartnershipApplicationDto): Promise<PartnershipApplication> {
    // Generate unique reference number
    const referenceNumber = await this.generateUniqueReferenceNumber();

    // Create application with reference number
    const application = this.applicationRepository.create({
      ...data,
      referenceNumber,
      country: data.country || 'Burundi',
      preferredContactMethod: data.preferredContactMethod || 'email',
    });

    // Save to database
    const savedApplication = await this.applicationRepository.save(application);

    // Send confirmation email to applicant
    try {
      await this.mailService.sendPartnershipSubmissionConfirmation(
        savedApplication.email,
        {
          contactPerson: savedApplication.contactPerson,
          organizationName: savedApplication.organizationName,
          referenceNumber: savedApplication.referenceNumber,
          category: savedApplication.category,
        },
      );
      this.logger.log(`Confirmation email sent to ${savedApplication.email}`);
    } catch (error) {
      this.logger.error(`Failed to send confirmation email: ${error.message}`);
    }

    // Send email notification to admin
    try {
      await this.mailService.sendNewPartnershipApplicationAdmin(
        this.adminEmail,
        {
          organizationName: savedApplication.organizationName,
          contactPerson: savedApplication.contactPerson,
          email: savedApplication.email,
          phone: savedApplication.phone,
          category: savedApplication.category,
          referenceNumber: savedApplication.referenceNumber,
          description: savedApplication.description,
        },
      );
      this.logger.log(`Admin notification sent to ${this.adminEmail}`);
    } catch (error) {
      this.logger.error(`Failed to send admin notification: ${error.message}`);
    }

    // Send real-time notification to all admins
    try {
      await this.adminNotificationService.notifyNewPartnershipApplication({
        organizationName: savedApplication.organizationName,
        contactName: savedApplication.contactPerson,
        email: savedApplication.email,
        category: savedApplication.category,
      });
    } catch (error) {
      this.logger.error(`Failed to send real-time notification: ${error.message}`);
    }

    return savedApplication;
  }

  /**
   * Get all applications
   */
  async findAllApplications(
    pagination: PaginationDto,
    status?: PartnershipApplicationStatus,
  ): Promise<PaginatedResult<PartnershipApplication>> {
    const where = status ? { status } : {};

    const [items, total] = await this.applicationRepository.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: pagination.skip,
      take: pagination.take,
    });

    return createPaginatedResult(items, total, pagination);
  }

  /**
   * Get application by ID
   */
  async findApplicationById(id: string): Promise<PartnershipApplication> {
    const application = await this.applicationRepository.findOne({ where: { id } });
    if (!application) {
      throw new NotFoundException('Demande non trouvée');
    }
    return application;
  }

  /**
   * Update application status with email notifications
   */
  async updateApplicationStatus(
    id: string,
    status: PartnershipApplicationStatus,
    notes: string,
    reviewedBy: string,
    rejectionReason?: string,
    rejectionFeedback?: string,
  ): Promise<PartnershipApplication> {
    const application = await this.findApplicationById(id);

    if (application.status !== PartnershipApplicationStatus.PENDING) {
      throw new BadRequestException('Cette demande a déjà été traitée');
    }

    // Update application
    application.status = status;
    application.notes = notes;
    application.reviewedAt = new Date();
    application.reviewedBy = reviewedBy;

    // Store rejection details if rejected
    if (status === PartnershipApplicationStatus.REJECTED) {
      application.rejectionReason = rejectionReason || 'other';
      application.rejectionFeedback = rejectionFeedback || '';
    }

    const savedApplication = await this.applicationRepository.save(application);

    // Send appropriate email notification
    try {
      if (status === PartnershipApplicationStatus.APPROVED) {
        await this.mailService.sendPartnershipApprovalNotification(
          savedApplication.email,
          {
            contactPerson: savedApplication.contactPerson,
            organizationName: savedApplication.organizationName,
            referenceNumber: savedApplication.referenceNumber,
            notes: notes || undefined,
          },
        );
        this.logger.log(`Approval email sent to ${savedApplication.email}`);
      } else if (status === PartnershipApplicationStatus.REJECTED) {
        await this.mailService.sendPartnershipRejectionNotification(
          savedApplication.email,
          {
            contactPerson: savedApplication.contactPerson,
            organizationName: savedApplication.organizationName,
            referenceNumber: savedApplication.referenceNumber,
            rejectionReason: rejectionReason,
            rejectionFeedback: rejectionFeedback,
          },
        );
        this.logger.log(`Rejection email sent to ${savedApplication.email}`);
      }
    } catch (error) {
      this.logger.error(`Failed to send status update email: ${error.message}`);
    }

    return savedApplication;
  }

  /**
   * Get application statistics
   */
  async getApplicationStats(): Promise<{
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  }> {
    const [total, pending, approved, rejected] = await Promise.all([
      this.applicationRepository.count(),
      this.applicationRepository.count({
        where: { status: PartnershipApplicationStatus.PENDING },
      }),
      this.applicationRepository.count({
        where: { status: PartnershipApplicationStatus.APPROVED },
      }),
      this.applicationRepository.count({
        where: { status: PartnershipApplicationStatus.REJECTED },
      }),
    ]);

    return { total, pending, approved, rejected };
  }

  // ==================== Partner Admin Methods ====================

  /**
   * Toggle partner active status
   */
  async toggleActive(id: string): Promise<Partner> {
    const partner = await this.findById(id);
    partner.isActive = !partner.isActive;
    return this.repository.save(partner);
  }

  /**
   * Toggle partner featured status
   */
  async toggleFeatured(id: string): Promise<Partner> {
    const partner = await this.findById(id);
    partner.featured = !partner.featured;
    return this.repository.save(partner);
  }

  /**
   * Get partner statistics (admin)
   */
  async getPartnerStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    featured: number;
    byCategory: Record<string, number>;
    byTier: Record<string, number>;
  }> {
    const total = await this.repository.count();
    const active = await this.repository.count({ where: { isActive: true } });
    const featured = await this.repository.count({ where: { featured: true } });

    // Get counts by category
    const categoryStats = await this.repository
      .createQueryBuilder('p')
      .select('p.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .groupBy('p.category')
      .getRawMany();

    const byCategory: Record<string, number> = {};
    categoryStats.forEach((stat: { category: string; count: string }) => {
      byCategory[stat.category] = parseInt(stat.count, 10);
    });

    // Get counts by tier
    const tierStats = await this.repository
      .createQueryBuilder('p')
      .select('p.tier', 'tier')
      .addSelect('COUNT(*)', 'count')
      .groupBy('p.tier')
      .getRawMany();

    const byTier: Record<string, number> = {};
    tierStats.forEach((stat: { tier: string; count: string }) => {
      byTier[stat.tier] = parseInt(stat.count, 10);
    });

    return {
      total,
      active,
      inactive: total - active,
      featured,
      byCategory,
      byTier,
    };
  }

  /**
   * Find all partners with filters (admin)
   */
  async findAllWithFilters(
    pagination: PaginationDto,
    filters?: {
      search?: string;
      category?: PartnerCategory;
      tier?: string;
      isActive?: boolean;
      featured?: boolean;
    },
  ): Promise<PaginatedResult<Partner>> {
    const queryBuilder = this.repository.createQueryBuilder('partner');

    // Apply search filter
    if (filters?.search) {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(partner.name) LIKE :search OR LOWER(partner.description_fr) LIKE :search)',
        { search: searchTerm },
      );
    }

    // Apply category filter
    if (filters?.category) {
      queryBuilder.andWhere('partner.category = :category', { category: filters.category });
    }

    // Apply tier filter
    if (filters?.tier) {
      queryBuilder.andWhere('partner.tier = :tier', { tier: filters.tier });
    }

    // Apply active filter
    if (filters?.isActive !== undefined) {
      queryBuilder.andWhere('partner.is_active = :isActive', { isActive: filters.isActive });
    }

    // Apply featured filter
    if (filters?.featured !== undefined) {
      queryBuilder.andWhere('partner.featured = :featured', { featured: filters.featured });
    }

    // Order by tier (platinum first) then by order
    queryBuilder.orderBy('partner.tier', 'ASC').addOrderBy('partner.order', 'ASC');

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    queryBuilder.skip(pagination.skip).take(pagination.take);

    const items = await queryBuilder.getMany();

    return createPaginatedResult(items, total, pagination);
  }

  // ==================== Partner Activation ====================

  /**
   * Activate an approved partnership application into an active Partner
   * Creates a Partner record from the application data and links them
   */
  async activatePartner(
    applicationId: string,
    activationData: ActivatePartnerDto,
    activatedBy: string,
  ): Promise<{ partner: Partner; application: PartnershipApplication }> {
    // Get the application
    const application = await this.applicationRepository.findOne({
      where: { id: applicationId },
      relations: ['partner'],
    });

    if (!application) {
      throw new NotFoundException('Demande de partenariat non trouvée');
    }

    // Validate application status
    if (application.status !== PartnershipApplicationStatus.APPROVED) {
      throw new BadRequestException(
        'Seules les demandes approuvées peuvent être activées. Statut actuel: ' + application.status,
      );
    }

    // Check if already activated
    if (application.partnerId) {
      throw new BadRequestException(
        'Cette demande a déjà été activée. Le partenaire existe déjà.',
      );
    }

    // Generate unique slug for the partner
    let slug = generateSlug(application.organizationName);
    const existingPartner = await this.repository.findOne({ where: { slug } });
    if (existingPartner) {
      // Add timestamp to make slug unique
      slug = `${slug}-${Date.now().toString().slice(-6)}`;
    }

    // Create Partner from application data
    const partner = this.repository.create({
      // From application
      name: application.organizationName,
      slug,
      category: application.category,
      website: application.website || undefined,
      contactName: application.contactPerson,
      contactEmail: application.email,
      contactPhone: application.phone,
      descriptionFr: application.description,

      // From activation data (admin provides)
      logo: activationData.logo || undefined,
      tier: activationData.tier || PartnershipTier.BRONZE,
      descriptionEn: activationData.descriptionEn || undefined,
      partnerSince: activationData.partnerSince 
        ? new Date(activationData.partnerSince) 
        : new Date(),
      benefits: activationData.benefits || [],
      featured: activationData.featured || false,

      // Defaults
      isActive: true,
      order: 0,
    });

    // Save the partner
    const savedPartner = await this.repository.save(partner);

    // Update the application with partner link
    application.partnerId = savedPartner.id;
    application.activatedAt = new Date();
    application.reviewedBy = activatedBy; // Update reviewer if different

    const savedApplication = await this.applicationRepository.save(application);

    this.logger.log(
      `Partnership application ${application.referenceNumber} activated as Partner ${savedPartner.id} (${savedPartner.name})`,
    );

    return {
      partner: savedPartner,
      application: savedApplication,
    };
  }

  /**
   * Find all active partners (public)
   */
  async findAllActive(): Promise<Partner[]> {
    return this.repository.find({
      where: { isActive: true },
      order: { tier: 'ASC', order: 'ASC' },
    });
  }
}
