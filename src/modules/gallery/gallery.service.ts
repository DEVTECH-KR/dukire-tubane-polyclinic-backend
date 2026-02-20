import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BaseCrudService } from '@shared/services/base-crud.service';
import { GalleryItem } from './entities/gallery-item.entity';
import { GalleryCategory } from '@shared/enums';
import { GalleryFilterDto } from './dto';
import { PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';

@Injectable()
export class GalleryService extends BaseCrudService<GalleryItem> {
  constructor(
    @InjectRepository(GalleryItem)
    repository: Repository<GalleryItem>,
  ) {
    super(repository);
  }

  /**
   * Find all gallery items with filtering and pagination
   */
  async findAllWithFilters(filters: GalleryFilterDto): Promise<PaginatedResult<GalleryItem>> {
    const queryBuilder = this.repository.createQueryBuilder('gallery');

    // Apply search filter
    if (filters.search) {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(gallery.title) LIKE :search OR LOWER(gallery.titleFr) LIKE :search OR LOWER(gallery.description) LIKE :search OR LOWER(gallery.descriptionFr) LIKE :search)',
        { search: searchTerm },
      );
    }

    // Apply category filter
    if (filters.category) {
      queryBuilder.andWhere('gallery.category = :category', {
        category: filters.category,
      });
    }

    // Apply active status filter - isActive is a string ('true'/'false')
    if (filters.isActive !== undefined) {
      const isActiveBoolean = filters.isActive === 'true';
      queryBuilder.andWhere('gallery.isActive = :isActive', {
        isActive: isActiveBoolean,
      });
    }

    // Apply sorting
    const sortBy = filters.sortBy || 'order';
    const sortOrder = filters.sortOrder || 'ASC';
    
    // Validate sortBy field to prevent SQL injection
    const allowedSortFields = ['titleFr', 'title', 'category', 'order', 'createdAt', 'updatedAt'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'order';
    
    queryBuilder.orderBy(`gallery.${safeSortBy}`, sortOrder);
    
    // Add secondary sort for consistency
    if (safeSortBy !== 'createdAt') {
      queryBuilder.addOrderBy('gallery.createdAt', 'DESC');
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
   * Find items by category
   */
  async findByCategory(category: GalleryCategory): Promise<GalleryItem[]> {
    return this.repository.find({
      where: { category, isActive: true },
      order: { order: 'ASC' },
    });
  }

  /**
   * Get available categories
   */
  async getCategories(): Promise<{ category: GalleryCategory; count: number }[]> {
    const result = await this.repository
      .createQueryBuilder('g')
      .select('g.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .where('g.is_active = :active', { active: true })
      .groupBy('g.category')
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
      .createQueryBuilder('gallery')
      .select('gallery.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .groupBy('gallery.category')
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
