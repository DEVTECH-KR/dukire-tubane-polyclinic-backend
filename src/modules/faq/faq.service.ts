import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BaseCrudService } from '@shared/services/base-crud.service';
import { FAQ } from './entities/faq.entity';
import { FAQCategory } from '@shared/enums';
import { FAQFilterDto } from './dto';
import { PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';

@Injectable()
export class FaqService extends BaseCrudService<FAQ> {
  constructor(
    @InjectRepository(FAQ)
    repository: Repository<FAQ>,
  ) {
    super(repository);
  }

  /**
   * Find all FAQs with filtering and pagination
   */
  async findAllWithFilters(filters: FAQFilterDto): Promise<PaginatedResult<FAQ>> {
    const queryBuilder = this.repository.createQueryBuilder('faq');

    // Apply search filter
    if (filters.search) {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(faq.question) LIKE :search OR LOWER(faq.questionFr) LIKE :search OR LOWER(faq.answer) LIKE :search OR LOWER(faq.answerFr) LIKE :search)',
        { search: searchTerm },
      );
    }

    // Apply category filter
    if (filters.category) {
      queryBuilder.andWhere('faq.category = :category', {
        category: filters.category,
      });
    }

    // Apply active status filter - isActive is a string ('true'/'false')
    if (filters.isActive !== undefined) {
      const isActiveBoolean = filters.isActive === 'true';
      queryBuilder.andWhere('faq.isActive = :isActive', {
        isActive: isActiveBoolean,
      });
    }

    // Apply sorting
    const sortBy = filters.sortBy || 'order';
    const sortOrder = filters.sortOrder || 'ASC';
    
    // Validate sortBy field to prevent SQL injection
    const allowedSortFields = ['questionFr', 'question', 'category', 'order', 'createdAt', 'updatedAt'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'order';
    
    queryBuilder.orderBy(`faq.${safeSortBy}`, sortOrder);
    
    // Add secondary sort for consistency
    if (safeSortBy !== 'createdAt') {
      queryBuilder.addOrderBy('faq.createdAt', 'DESC');
    }

    // Get total count before pagination
    const total = await queryBuilder.getCount();

    // Apply pagination
    queryBuilder.skip(filters.skip).take(filters.take);

    // Execute query
    const items = await queryBuilder.getMany();

    return createPaginatedResult(items, total, filters);
  }

  /**
   * Find FAQs by category
   */
  async findByCategory(category: FAQCategory): Promise<FAQ[]> {
    return this.repository.find({
      where: { category, isActive: true },
      order: { order: 'ASC' },
    });
  }

  /**
   * Get available categories with counts
   */
  async getCategories(): Promise<{ category: FAQCategory; count: number }[]> {
    const result = await this.repository
      .createQueryBuilder('f')
      .select('f.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .where('f.is_active = :active', { active: true })
      .groupBy('f.category')
      .getRawMany();

    return result;
  }

  /**
   * Get admin statistics
   */
  async getAdminStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    byCategory: Record<string, number>;
  }> {
    const total = await this.repository.count();
    const active = await this.repository.count({ where: { isActive: true } });

    // Get counts by category
    const categoryStats = await this.repository
      .createQueryBuilder('faq')
      .select('faq.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .groupBy('faq.category')
      .getRawMany();

    const byCategory: Record<string, number> = {};
    categoryStats.forEach((stat: { category: string; count: string }) => {
      byCategory[stat.category] = parseInt(stat.count, 10);
    });

    return {
      total,
      active,
      inactive: total - active,
      byCategory,
    };
  }
}
