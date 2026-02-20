import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';

import { Notification } from './entities/notification.entity';
import { NotificationType } from '@shared/enums';
import { PaginationDto, PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly repository: Repository<Notification>,
  ) {}

  /**
   * Get user notifications
   */
  async findByUser(
    userId: string,
    pagination: PaginationDto,
    unreadOnly: boolean = false,
  ): Promise<PaginatedResult<Notification>> {
    const where: any = { userId };
    if (unreadOnly) {
      where.read = false;
    }

    const [items, total] = await this.repository.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: pagination.skip,
      take: pagination.take,
    });

    return createPaginatedResult(items, total, pagination);
  }

  /**
   * Get unread count for user
   */
  async getUnreadCount(userId: string): Promise<number> {
    return this.repository.count({
      where: { userId, read: false },
    });
  }

  /**
   * Create notification
   */
  async create(data: {
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    actionUrl?: string;
    metadata?: Record<string, unknown>;
  }): Promise<Notification> {
    const notification = this.repository.create(data);
    return this.repository.save(notification);
  }

  /**
   * Create notification for multiple users
   */
  async createForUsers(
    userIds: string[],
    data: {
      type: NotificationType;
      title: string;
      message: string;
      actionUrl?: string;
      metadata?: Record<string, unknown>;
    },
  ): Promise<Notification[]> {
    const notifications = userIds.map((userId) =>
      this.repository.create({ ...data, userId }),
    );
    return this.repository.save(notifications);
  }

  /**
   * Mark notification as read
   */
  async markAsRead(id: string, userId: string): Promise<Notification | null> {
    const notification = await this.repository.findOne({
      where: { id, userId },
    });

    if (notification && !notification.read) {
      notification.read = true;
      return this.repository.save(notification);
    }

    return notification;
  }

  /**
   * Mark all notifications as read for user
   */
  async markAllAsRead(userId: string): Promise<void> {
    await this.repository.update({ userId, read: false }, { read: true });
  }

  /**
   * Delete notification
   */
  async delete(id: string, userId: string): Promise<void> {
    await this.repository.delete({ id, userId });
  }

  /**
   * Delete all notifications for user
   */
  async deleteAll(userId: string): Promise<void> {
    await this.repository.delete({ userId });
  }

  /**
   * Delete read notifications older than X days
   */
  async cleanupOldNotifications(daysOld: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await this.repository
      .createQueryBuilder()
      .delete()
      .where('read = :read', { read: true })
      .andWhere('created_at < :cutoff', { cutoff: cutoffDate })
      .execute();

    return result.affected || 0;
  }
}
