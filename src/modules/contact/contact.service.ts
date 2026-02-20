import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';

import { ContactMessage } from './entities/contact-message.entity';
import { NewsletterSubscriber } from './entities/newsletter-subscriber.entity';
import { ContactMessageStatus, SubscriberStatus } from '@shared/enums';
import { MailService } from '@shared/mail/mail.service';
import { AdminNotificationService } from '../notifications/admin-notification.service';
import { PaginationDto, PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';

@Injectable()
export class ContactService {
  constructor(
    @InjectRepository(ContactMessage)
    private readonly messageRepository: Repository<ContactMessage>,
    @InjectRepository(NewsletterSubscriber)
    private readonly subscriberRepository: Repository<NewsletterSubscriber>,
    private readonly mailService: MailService,
    private readonly adminNotificationService: AdminNotificationService,
  ) {}

  // ==================== Contact Messages ====================

  /**
   * Submit contact form (public)
   */
  async submitMessage(data: Partial<ContactMessage>): Promise<ContactMessage> {
    const message = this.messageRepository.create(data);
    const saved = await this.messageRepository.save(message);

    // Send auto-reply
    try {
      await this.mailService.sendContactAutoReply(saved.email, saved.name);
    } catch (error) {
      console.error('Failed to send contact auto-reply:', error);
    }

    // Send real-time notification to all admins
    try {
      await this.adminNotificationService.notifyNewContactMessage({
        name: saved.name,
        email: saved.email,
        subject: saved.subject,
        type: saved.type,
      });
    } catch (error) {
      console.error('Failed to send admin notification:', error);
    }

    return saved;
  }

  /**
   * Get all messages with filters
   */
  async findAllMessages(
    pagination: PaginationDto,
    filters?: {
      status?: ContactMessageStatus;
      type?: string;
      search?: string;
    },
  ): Promise<PaginatedResult<ContactMessage>> {
    const query = this.messageRepository.createQueryBuilder('m');

    // Apply status filter
    if (filters?.status) {
      query.andWhere('m.status = :status', { status: filters.status });
    }

    // Apply type filter
    if (filters?.type) {
      query.andWhere('m.type = :type', { type: filters.type });
    }

    // Apply search filter (search in name, email, subject, message)
    if (filters?.search) {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      query.andWhere(
        '(LOWER(m.name) LIKE :search OR LOWER(m.email) LIKE :search OR LOWER(m.subject) LIKE :search OR LOWER(m.message) LIKE :search)',
        { search: searchTerm },
      );
    }

    // Order by creation date (newest first)
    query.orderBy('m.created_at', 'DESC');

    // Get total count
    const total = await query.getCount();

    // Apply pagination
    query.skip(pagination.skip).take(pagination.take);

    const items = await query.getMany();

    return createPaginatedResult(items, total, pagination);
  }

  /**
   * Get message by ID
   */
  async findMessageById(id: string): Promise<ContactMessage> {
    const message = await this.messageRepository.findOne({ where: { id } });
    if (!message) {
      throw new NotFoundException('Message non trouvé');
    }
    return message;
  }

  /**
   * Mark message as read
   */
  async markAsRead(id: string): Promise<ContactMessage> {
    const message = await this.findMessageById(id);
    if (message.status === ContactMessageStatus.UNREAD) {
      message.status = ContactMessageStatus.READ;
      await this.messageRepository.save(message);
    }
    return message;
  }

  /**
   * Reply to message
   */
  async replyToMessage(
    id: string,
    reply: string,
    repliedBy: string,
  ): Promise<ContactMessage> {
    const message = await this.findMessageById(id);

    message.reply = reply;
    message.status = ContactMessageStatus.REPLIED;
    message.repliedAt = new Date();
    message.repliedBy = repliedBy;

    const savedMessage = await this.messageRepository.save(message);

    // Send reply email to the sender
    try {
      await this.mailService.sendContactMessageReply(message.email, {
        name: message.name,
        originalSubject: message.subject,
        originalMessage: message.message,
        reply: reply,
      });
    } catch (error) {
      // Log error but don't fail the operation
      console.error('Failed to send reply email:', error.message);
    }

    return savedMessage;
  }

  /**
   * Get message statistics
   */
  async getMessageStats(): Promise<{
    total: number;
    unread: number;
    read: number;
    replied: number;
  }> {
    const [total, unread, read, replied] = await Promise.all([
      this.messageRepository.count(),
      this.messageRepository.count({ where: { status: ContactMessageStatus.UNREAD } }),
      this.messageRepository.count({ where: { status: ContactMessageStatus.READ } }),
      this.messageRepository.count({ where: { status: ContactMessageStatus.REPLIED } }),
    ]);

    return { total, unread, read, replied };
  }

  /**
   * Delete a message
   */
  async deleteMessage(id: string): Promise<void> {
    const message = await this.findMessageById(id);
    await this.messageRepository.remove(message);
  }

  /**
   * Delete multiple messages
   */
  async deleteMultipleMessages(ids: string[]): Promise<{ deleted: number }> {
    const result = await this.messageRepository.delete(ids);
    return { deleted: result.affected || 0 };
  }

  // ==================== Newsletter ====================

  /**
   * Subscribe to newsletter (public)
   */
  async subscribe(email: string, name?: string): Promise<NewsletterSubscriber> {
    const existing = await this.subscriberRepository.findOne({
      where: { email: email.toLowerCase() },
    });

    if (existing) {
      if (existing.status === SubscriberStatus.ACTIVE) {
        throw new ConflictException('Cette adresse email est déjà inscrite');
      }
      // Reactivate subscription
      existing.status = SubscriberStatus.ACTIVE;
      existing.subscribedAt = new Date();
      existing.unsubscribedAt = null;
      const saved = await this.subscriberRepository.save(existing);
      
      // Send welcome email for reactivated subscriber
      this.sendWelcomeEmail(saved).catch((err) => {
        console.error('Failed to send welcome email:', err.message);
      });

      // Send notification to admins
      this.adminNotificationService.notifyNewSubscription({
        email: saved.email,
        name: saved.name,
      }).catch((err) => {
        console.error('Failed to send admin notification:', err.message);
      });
      
      return saved;
    }

    const subscriber = this.subscriberRepository.create({
      email: email.toLowerCase(),
      name,
    });

    const saved = await this.subscriberRepository.save(subscriber);
    
    // Send welcome email for new subscriber
    this.sendWelcomeEmail(saved).catch((err) => {
      console.error('Failed to send welcome email:', err.message);
    });

    // Send notification to admins
    this.adminNotificationService.notifyNewSubscription({
      email: saved.email,
      name: saved.name,
    }).catch((err) => {
      console.error('Failed to send admin notification:', err.message);
    });

    return saved;
  }

  /**
   * Send welcome email to subscriber (async, non-blocking)
   */
  private async sendWelcomeEmail(subscriber: NewsletterSubscriber): Promise<void> {
    if (subscriber.welcomeEmailSent) return;

    try {
      await this.mailService.sendNewsletterWelcome(subscriber.email, {
        name: subscriber.name,
        unsubscribeToken: subscriber.unsubscribeToken,
      });
      
      // Mark welcome email as sent
      subscriber.welcomeEmailSent = true;
      await this.subscriberRepository.save(subscriber);
    } catch (error) {
      console.error(`Failed to send welcome email to ${subscriber.email}:`, error.message);
    }
  }

  /**
   * Unsubscribe from newsletter by email
   */
  async unsubscribe(email: string): Promise<void> {
    const subscriber = await this.subscriberRepository.findOne({
      where: { email: email.toLowerCase() },
    });

    if (subscriber && subscriber.status === SubscriberStatus.ACTIVE) {
      subscriber.status = SubscriberStatus.UNSUBSCRIBED;
      subscriber.unsubscribedAt = new Date();
      await this.subscriberRepository.save(subscriber);
    }
  }

  /**
   * Unsubscribe from newsletter by token (secure, from email link)
   */
  async unsubscribeByToken(token: string): Promise<{ email: string }> {
    const subscriber = await this.subscriberRepository.findOne({
      where: { unsubscribeToken: token },
    });

    if (!subscriber) {
      throw new NotFoundException('Lien de désabonnement invalide ou expiré');
    }

    if (subscriber.status === SubscriberStatus.UNSUBSCRIBED) {
      return { email: subscriber.email };
    }

    subscriber.status = SubscriberStatus.UNSUBSCRIBED;
    subscriber.unsubscribedAt = new Date();
    await this.subscriberRepository.save(subscriber);

    return { email: subscriber.email };
  }

  /**
   * Get subscriber by token (for unsubscribe page)
   */
  async getSubscriberByToken(token: string): Promise<{ email: string; status: string }> {
    const subscriber = await this.subscriberRepository.findOne({
      where: { unsubscribeToken: token },
    });

    if (!subscriber) {
      throw new NotFoundException('Lien invalide');
    }

    return { email: subscriber.email, status: subscriber.status };
  }

  /**
   * Get all subscribers with filters
   */
  async findAllSubscribers(
    pagination: PaginationDto,
    status?: SubscriberStatus,
    search?: string,
  ): Promise<PaginatedResult<NewsletterSubscriber>> {
    const query = this.subscriberRepository.createQueryBuilder('s');

    if (status) {
      query.andWhere('s.status = :status', { status });
    }

    if (search) {
      query.andWhere('(s.email ILIKE :search OR s.name ILIKE :search)', {
        search: `%${search}%`,
      });
    }

    query.orderBy('s.subscribedAt', 'DESC');

    const [items, total] = await query
      .skip(pagination.skip)
      .take(pagination.take)
      .getManyAndCount();

    return createPaginatedResult(items, total, pagination);
  }

  /**
   * Add subscriber manually (admin)
   */
  async addSubscriber(email: string, name?: string): Promise<NewsletterSubscriber> {
    const existing = await this.subscriberRepository.findOne({
      where: { email: email.toLowerCase() },
    });

    if (existing) {
      throw new ConflictException('Cette adresse email existe déjà');
    }

    const subscriber = this.subscriberRepository.create({
      email: email.toLowerCase(),
      name,
      source: 'manual' as any,
    });

    return this.subscriberRepository.save(subscriber);
  }

  /**
   * Delete subscriber
   */
  async deleteSubscriber(id: string): Promise<void> {
    const subscriber = await this.subscriberRepository.findOne({ where: { id } });
    if (!subscriber) {
      throw new NotFoundException('Abonné non trouvé');
    }
    await this.subscriberRepository.remove(subscriber);
  }

  /**
   * Get subscriber statistics
   */
  async getSubscriberStats(): Promise<{
    total: number;
    active: number;
    unsubscribed: number;
    thisMonth: number;
  }> {
    const monthAgo = new Date();
    monthAgo.setMonth(monthAgo.getMonth() - 1);

    const [total, active, unsubscribed] = await Promise.all([
      this.subscriberRepository.count(),
      this.subscriberRepository.count({ where: { status: SubscriberStatus.ACTIVE } }),
      this.subscriberRepository.count({ where: { status: SubscriberStatus.UNSUBSCRIBED } }),
    ]);

    const thisMonth = await this.subscriberRepository
      .createQueryBuilder('s')
      .where('s.subscribed_at >= :monthAgo', { monthAgo })
      .getCount();

    return { total, active, unsubscribed, thisMonth };
  }
}
