import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { NewsletterCampaign, CampaignStatus } from './entities/newsletter-campaign.entity';
import { NewsletterSubscriber } from './entities/newsletter-subscriber.entity';
import { MailService } from '@shared/mail/mail.service';
import { SubscriberStatus } from '@shared/enums';
import { PaginationDto, PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';

export interface CreateCampaignDto {
  subject: string;
  previewText?: string;
  content: string;
  scheduledAt?: Date;
}

export interface UpdateCampaignDto {
  subject?: string;
  previewText?: string;
  content?: string;
  scheduledAt?: Date;
}

@Injectable()
export class NewsletterCampaignService {
  constructor(
    @InjectRepository(NewsletterCampaign)
    private readonly campaignRepository: Repository<NewsletterCampaign>,
    @InjectRepository(NewsletterSubscriber)
    private readonly subscriberRepository: Repository<NewsletterSubscriber>,
    private readonly mailService: MailService,
  ) {}

  // ==================== Campaign CRUD ====================

  /**
   * Create a new campaign
   */
  async create(data: CreateCampaignDto, userId: string): Promise<NewsletterCampaign> {
    const campaign = this.campaignRepository.create({
      ...data,
      createdById: userId,
      status: data.scheduledAt ? CampaignStatus.SCHEDULED : CampaignStatus.DRAFT,
    });
    return this.campaignRepository.save(campaign);
  }

  /**
   * Get all campaigns with pagination
   */
  async findAll(
    pagination: PaginationDto,
    status?: CampaignStatus,
  ): Promise<PaginatedResult<NewsletterCampaign>> {
    const query = this.campaignRepository
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.createdBy', 'createdBy')
      .leftJoinAndSelect('c.sentBy', 'sentBy');

    if (status) {
      query.andWhere('c.status = :status', { status });
    }

    // Use entity property name, not database column name
    query.orderBy('c.createdAt', 'DESC');

    const total = await query.getCount();
    query.skip(pagination.skip).take(pagination.take);

    const items = await query.getMany();
    return createPaginatedResult(items, total, pagination);
  }

  /**
   * Get campaign by ID
   */
  async findById(id: string): Promise<NewsletterCampaign> {
    const campaign = await this.campaignRepository.findOne({
      where: { id },
      relations: ['createdBy', 'sentBy'],
    });
    if (!campaign) {
      throw new NotFoundException('Campagne non trouvée');
    }
    return campaign;
  }

  /**
   * Update a campaign
   */
  async update(id: string, data: UpdateCampaignDto): Promise<NewsletterCampaign> {
    const campaign = await this.findById(id);

    if (campaign.status === CampaignStatus.SENT || campaign.status === CampaignStatus.SENDING) {
      throw new BadRequestException('Impossible de modifier une campagne déjà envoyée');
    }

    Object.assign(campaign, data);

    // Update status based on scheduledAt
    if (data.scheduledAt) {
      campaign.status = CampaignStatus.SCHEDULED;
    } else if (campaign.status === CampaignStatus.SCHEDULED && !data.scheduledAt) {
      campaign.status = CampaignStatus.DRAFT;
    }

    return this.campaignRepository.save(campaign);
  }

  /**
   * Delete a campaign
   */
  async delete(id: string): Promise<void> {
    const campaign = await this.findById(id);

    if (campaign.status === CampaignStatus.SENDING) {
      throw new BadRequestException('Impossible de supprimer une campagne en cours d\'envoi');
    }

    await this.campaignRepository.remove(campaign);
  }

  /**
   * Duplicate a campaign
   */
  async duplicate(id: string, userId: string): Promise<NewsletterCampaign> {
    const original = await this.findById(id);

    const duplicate = this.campaignRepository.create({
      subject: `${original.subject} (copie)`,
      previewText: original.previewText,
      content: original.content,
      status: CampaignStatus.DRAFT,
      createdById: userId,
    });

    return this.campaignRepository.save(duplicate);
  }

  // ==================== Campaign Sending ====================

  /**
   * Get available recipients for a campaign
   */
  async getAvailableRecipients(id: string): Promise<{
    subscribers: Array<{ id: string; email: string; name: string | null }>;
    total: number;
  }> {
    // Verify campaign exists
    await this.findById(id);

    // Get all active subscribers
    const subscribers = await this.subscriberRepository.find({
      where: { status: SubscriberStatus.ACTIVE },
      select: ['id', 'email', 'name'],
      order: { email: 'ASC' },
    });

    return {
      subscribers: subscribers.map((s) => ({
        id: s.id,
        email: s.email,
        name: s.name,
      })),
      total: subscribers.length,
    };
  }

  /**
   * Send a campaign to selected subscribers or all active subscribers
   */
  async send(
    id: string,
    userId: string,
    options?: { sendToAll?: boolean; subscriberIds?: string[] },
  ): Promise<NewsletterCampaign> {
    const campaign = await this.findById(id);

    if (campaign.status === CampaignStatus.SENT) {
      throw new BadRequestException('Cette campagne a déjà été envoyée');
    }

    if (campaign.status === CampaignStatus.SENDING) {
      throw new BadRequestException('Cette campagne est en cours d\'envoi');
    }

    let subscribers: NewsletterSubscriber[];

    // Determine which subscribers to send to
    if (options?.subscriberIds && options.subscriberIds.length > 0 && !options.sendToAll) {
      // Send to specific subscribers
      subscribers = await this.subscriberRepository
        .createQueryBuilder('s')
        .where('s.id IN (:...ids)', { ids: options.subscriberIds })
        .andWhere('s.status = :status', { status: SubscriberStatus.ACTIVE })
        .getMany();

      if (subscribers.length === 0) {
        throw new BadRequestException('Aucun des abonnés sélectionnés n\'est actif');
      }
    } else {
      // Send to all active subscribers
      subscribers = await this.subscriberRepository.find({
        where: { status: SubscriberStatus.ACTIVE },
      });

      if (subscribers.length === 0) {
        throw new BadRequestException('Aucun abonné actif pour recevoir cette campagne');
      }
    }

    // Update campaign status
    campaign.status = CampaignStatus.SENDING;
    campaign.recipientsCount = subscribers.length;
    campaign.sentById = userId;
    await this.campaignRepository.save(campaign);

    // Send emails in batches (async, don't wait)
    this.sendCampaignEmails(campaign, subscribers).catch((error) => {
      console.error('Error sending campaign emails:', error);
    });

    return campaign;
  }

  /**
   * Send campaign emails to subscribers (background process)
   */
  private async sendCampaignEmails(
    campaign: NewsletterCampaign,
    subscribers: NewsletterSubscriber[],
  ): Promise<void> {
    let sentCount = 0;
    let failedCount = 0;

    for (const subscriber of subscribers) {
      try {
        await this.mailService.sendNewsletterCampaign(
          subscriber.email,
          {
            subject: campaign.subject,
            previewText: campaign.previewText,
            content: campaign.content,
            subscriberName: subscriber.name,
            unsubscribeToken: subscriber.unsubscribeToken,
          },
        );
        sentCount++;
      } catch (error) {
        console.error(`Failed to send to ${subscriber.email}:`, error.message);
        failedCount++;
      }

      // Small delay to avoid overwhelming the mail server
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    // Update campaign with final counts
    campaign.status = CampaignStatus.SENT;
    campaign.sentAt = new Date();
    campaign.sentCount = sentCount;
    campaign.failedCount = failedCount;
    await this.campaignRepository.save(campaign);
  }

  /**
   * Send test email
   */
  async sendTest(id: string, email: string): Promise<{ success: boolean }> {
    const campaign = await this.findById(id);

    await this.mailService.sendNewsletterCampaign(email, {
      subject: `[TEST] ${campaign.subject}`,
      previewText: campaign.previewText,
      content: campaign.content,
      subscriberName: 'Test User',
      unsubscribeToken: 'test-token',
    });

    return { success: true };
  }

  // ==================== Statistics ====================

  /**
   * Get campaign statistics
   */
  async getStats(): Promise<{
    total: number;
    draft: number;
    scheduled: number;
    sent: number;
    totalSent: number;
    totalOpened: number;
  }> {
    const [total, draft, scheduled, sent] = await Promise.all([
      this.campaignRepository.count(),
      this.campaignRepository.count({ where: { status: CampaignStatus.DRAFT } }),
      this.campaignRepository.count({ where: { status: CampaignStatus.SCHEDULED } }),
      this.campaignRepository.count({ where: { status: CampaignStatus.SENT } }),
    ]);

    // Get aggregate stats for sent campaigns
    const aggregateStats = await this.campaignRepository
      .createQueryBuilder('c')
      .select('SUM(c.sent_count)', 'totalSent')
      .addSelect('SUM(c.open_count)', 'totalOpened')
      .where('c.status = :status', { status: CampaignStatus.SENT })
      .getRawOne();

    return {
      total,
      draft,
      scheduled,
      sent,
      totalSent: parseInt(aggregateStats?.totalSent || '0', 10),
      totalOpened: parseInt(aggregateStats?.totalOpened || '0', 10),
    };
  }
}
