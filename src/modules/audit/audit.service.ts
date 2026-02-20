import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, ILike } from 'typeorm';

import { AuditLog } from './entities/audit-log.entity';
import { User } from '@modules/auth/entities/user.entity';
import { AuditAction } from '@shared/enums';
import { PaginationDto, PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';

export interface AuditLogData {
  user: User;
  action: AuditAction;
  resource: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly repository: Repository<AuditLog>,
  ) {}

  /**
   * Create audit log entry
   */
  async log(data: AuditLogData): Promise<AuditLog> {
    const entry = this.repository.create({
      userId: data.user.id,
      userName: data.user.fullName,
      userEmail: data.user.email,
      action: data.action,
      resource: data.resource,
      resourceId: data.resourceId,
      details: data.details,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
    });

    return this.repository.save(entry);
  }

  /**
   * Get audit logs with filters
   */
  async findAll(
    pagination: PaginationDto,
    filters?: {
      action?: AuditAction;
      resource?: string;
      userId?: string;
      startDate?: Date;
      endDate?: Date;
      search?: string;
    },
  ): Promise<PaginatedResult<AuditLog>> {
    const query = this.repository
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.user', 'user')
      .orderBy('log.timestamp', 'DESC');

    if (filters?.action) {
      query.andWhere('log.action = :action', { action: filters.action });
    }

    if (filters?.resource) {
      query.andWhere('log.resource = :resource', { resource: filters.resource });
    }

    if (filters?.userId) {
      query.andWhere('log.userId = :userId', { userId: filters.userId });
    }

    if (filters?.startDate) {
      query.andWhere('log.timestamp >= :start', { start: filters.startDate });
    }
    if (filters?.endDate) {
      query.andWhere('log.timestamp <= :end', { end: filters.endDate });
    }

    if (filters?.search) {
      query.andWhere(
        '(log.user_name ILIKE :search OR log.user_email ILIKE :search OR log.resource ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    const [items, total] = await query
      .skip(pagination.skip)
      .take(pagination.take)
      .getManyAndCount();

    return createPaginatedResult(items, total, pagination);
  }

  /**
   * Get logs for specific resource
   */
  async findByResource(
    resource: string,
    resourceId: string,
    pagination: PaginationDto,
  ): Promise<PaginatedResult<AuditLog>> {
    const [items, total] = await this.repository.findAndCount({
      where: { resource, resourceId },
      order: { timestamp: 'DESC' },
      skip: pagination.skip,
      take: pagination.take,
      relations: ['user'],
    });

    return createPaginatedResult(items, total, pagination);
  }

  /**
   * Get logs for specific user
   */
  async findByUser(
    userId: string,
    pagination: PaginationDto,
  ): Promise<PaginatedResult<AuditLog>> {
    const [items, total] = await this.repository.findAndCount({
      where: { userId },
      order: { timestamp: 'DESC' },
      skip: pagination.skip,
      take: pagination.take,
    });

    return createPaginatedResult(items, total, pagination);
  }

  /**
   * Get audit statistics
   */
  async getStats(daysBack: number = 30): Promise<{
    total: number;
    byAction: { action: AuditAction; count: number }[];
    byResource: { resource: string; count: number }[];
    recentActivity: AuditLog[];
  }> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysBack);

    const total = await this.repository.count({
      where: { timestamp: Between(cutoffDate, new Date()) },
    });

    const byAction = await this.repository
      .createQueryBuilder('log')
      .select('log.action', 'action')
      .addSelect('COUNT(*)', 'count')
      .where('log.timestamp >= :cutoff', { cutoff: cutoffDate })
      .groupBy('log.action')
      .getRawMany();

    const byResource = await this.repository
      .createQueryBuilder('log')
      .select('log.resource', 'resource')
      .addSelect('COUNT(*)', 'count')
      .where('log.timestamp >= :cutoff', { cutoff: cutoffDate })
      .groupBy('log.resource')
      .orderBy('count', 'DESC')
      .limit(10)
      .getRawMany();

    const recentActivity = await this.repository.find({
      order: { timestamp: 'DESC' },
      take: 10,
      relations: ['user'],
    });

    return { total, byAction, byResource, recentActivity };
  }

  /**
   * Clean up old audit logs (older than specified days)
   */
  async cleanup(daysOld: number = 90): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await this.repository
      .createQueryBuilder()
      .delete()
      .where('timestamp < :cutoff', { cutoff: cutoffDate })
      .execute();

    return result.affected || 0;
  }
}
