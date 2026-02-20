import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BaseCrudService } from '@shared/services/base-crud.service';
import { Testimonial } from './entities/testimonial.entity';
import { TestimonialFilterDto } from './dto';
import { PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';

@Injectable()
export class TestimonialsService extends BaseCrudService<Testimonial> {
  constructor(
    @InjectRepository(Testimonial)
    repository: Repository<Testimonial>,
  ) {
    super(repository);
  }

  /**
   * Find all testimonials with filtering and pagination
   */
  async findAllWithFilters(filters: TestimonialFilterDto): Promise<PaginatedResult<Testimonial>> {
    const queryBuilder = this.repository.createQueryBuilder('testimonial');

    // Apply search filter
    if (filters.search) {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(testimonial.name) LIKE :search OR LOWER(testimonial.role) LIKE :search OR LOWER(testimonial.roleFr) LIKE :search OR LOWER(testimonial.content) LIKE :search OR LOWER(testimonial.contentFr) LIKE :search)',
        { search: searchTerm },
      );
    }

    // Apply department filter
    if (filters.department) {
      queryBuilder.andWhere('testimonial.department = :department', {
        department: filters.department,
      });
    }

    // Apply rating filter
    if (filters.rating !== undefined) {
      queryBuilder.andWhere('testimonial.rating = :rating', {
        rating: filters.rating,
      });
    }

    // Apply active status filter - isActive is a string ('true'/'false')
    if (filters.isActive !== undefined) {
      const isActiveBoolean = filters.isActive === 'true';
      queryBuilder.andWhere('testimonial.isActive = :isActive', {
        isActive: isActiveBoolean,
      });
    }

    // Apply featured status filter - isFeatured is a string ('true'/'false')
    if (filters.isFeatured !== undefined) {
      const isFeaturedBoolean = filters.isFeatured === 'true';
      queryBuilder.andWhere('testimonial.isFeatured = :isFeatured', {
        isFeatured: isFeaturedBoolean,
      });
    }

    // Apply sorting
    const sortBy = filters.sortBy || 'order';
    const sortOrder = filters.sortOrder || 'ASC';
    
    // Validate sortBy field to prevent SQL injection
    const allowedSortFields = ['name', 'role', 'rating', 'date', 'order', 'createdAt', 'updatedAt'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'order';
    
    queryBuilder.orderBy(`testimonial.${safeSortBy}`, sortOrder);
    
    // Add secondary sort for consistency
    if (safeSortBy !== 'createdAt') {
      queryBuilder.addOrderBy('testimonial.createdAt', 'DESC');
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
   * Find featured testimonials
   */
  async findFeatured(limit: number = 6): Promise<Testimonial[]> {
    return this.repository.find({
      where: { isActive: true, isFeatured: true },
      order: { order: 'ASC', rating: 'DESC' },
      take: limit,
    });
  }

  /**
   * Get testimonial statistics (public - active only)
   */
  async getStats(): Promise<{
    total: number;
    averageRating: number;
    fiveStarCount: number;
  }> {
    const stats = await this.repository
      .createQueryBuilder('t')
      .select('COUNT(*)', 'total')
      .addSelect('AVG(t.rating)', 'averageRating')
      .addSelect('SUM(CASE WHEN t.rating = 5 THEN 1 ELSE 0 END)', 'fiveStarCount')
      .where('t.is_active = :active', { active: true })
      .getRawOne();

    return {
      total: parseInt(stats.total) || 0,
      averageRating: parseFloat(stats.averageRating) || 0,
      fiveStarCount: parseInt(stats.fiveStarCount) || 0,
    };
  }

  /**
   * Get admin statistics (all testimonials)
   */
  async getAdminStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    featured: number;
    averageRating: number;
    byRating: Record<number, number>;
  }> {
    const total = await this.repository.count();
    const active = await this.repository.count({ where: { isActive: true } });
    const featured = await this.repository.count({ where: { isFeatured: true } });

    // Get average rating
    const avgResult = await this.repository
      .createQueryBuilder('t')
      .select('AVG(t.rating)', 'averageRating')
      .getRawOne();

    // Get counts by rating
    const ratingStats = await this.repository
      .createQueryBuilder('testimonial')
      .select('testimonial.rating', 'rating')
      .addSelect('COUNT(*)', 'count')
      .groupBy('testimonial.rating')
      .getRawMany();

    const byRating: Record<number, number> = {};
    ratingStats.forEach((stat: { rating: number; count: string }) => {
      byRating[stat.rating] = parseInt(stat.count, 10);
    });

    return {
      total,
      active,
      inactive: total - active,
      featured,
      averageRating: parseFloat(avgResult.averageRating) || 0,
      byRating,
    };
  }

  /**
   * Toggle featured status
   */
  async toggleFeatured(id: string): Promise<Testimonial> {
    const testimonial = await this.findById(id);
    testimonial.isFeatured = !testimonial.isFeatured;
    return this.repository.save(testimonial);
  }
}
