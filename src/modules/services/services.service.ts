import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BaseCrudService } from '@shared/services/base-crud.service';
import { Service } from './entities/service.entity';
import { ServiceCategory } from '@shared/enums';
import { ServiceFilterDto } from './dto';
import { PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';

@Injectable()
export class ServicesService extends BaseCrudService<Service> {
  constructor(
    @InjectRepository(Service)
    repository: Repository<Service>,
  ) {
    super(repository);
  }

  /**
   * Find all services with filtering and pagination
   */
  async findAllWithFilters(filters: ServiceFilterDto): Promise<PaginatedResult<Service>> {
    const queryBuilder = this.repository.createQueryBuilder('service');

    // Apply search filter
    if (filters.search) {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(service.name) LIKE :search OR LOWER(service.nameFr) LIKE :search OR LOWER(service.description) LIKE :search OR LOWER(service.descriptionFr) LIKE :search)',
        { search: searchTerm },
      );
    }

    // Apply category filter
    if (filters.category) {
      queryBuilder.andWhere('service.category = :category', {
        category: filters.category,
      });
    }

    // Apply active status filter - isActive is a string ('true'/'false')
    if (filters.isActive !== undefined) {
      const isActiveBoolean = filters.isActive === 'true';
      queryBuilder.andWhere('service.isActive = :isActive', {
        isActive: isActiveBoolean,
      });
    }

    // Apply featured filter - isFeatured is a string ('true'/'false')
    if (filters.isFeatured !== undefined) {
      const isFeaturedBoolean = filters.isFeatured === 'true';
      queryBuilder.andWhere('service.isFeatured = :isFeatured', {
        isFeatured: isFeaturedBoolean,
      });
    }

    // Apply 24h availability filter - isAvailable24h is a string ('true'/'false')
    if (filters.isAvailable24h !== undefined) {
      const isAvailable24hBoolean = filters.isAvailable24h === 'true';
      queryBuilder.andWhere('service.isAvailable24h = :isAvailable24h', {
        isAvailable24h: isAvailable24hBoolean,
      });
    }

    // Apply sorting
    const sortBy = filters.sortBy || 'order';
    const sortOrder = filters.sortOrder || 'ASC';
    
    // Validate sortBy field to prevent SQL injection
    const allowedSortFields = ['nameFr', 'name', 'category', 'order', 'createdAt', 'updatedAt'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'order';
    
    queryBuilder.orderBy(`service.${safeSortBy}`, sortOrder);
    
    // Add secondary sort for consistency
    if (safeSortBy !== 'createdAt') {
      queryBuilder.addOrderBy('service.createdAt', 'DESC');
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
   * Find services by category
   */
  async findByCategory(category: ServiceCategory): Promise<Service[]> {
    return this.repository.find({
      where: { category, isActive: true },
      order: { order: 'ASC' },
    });
  }

  /**
   * Get service statistics
   */
  async getStats(): Promise<{
    patientsServed: number;
    medicalExperts: number;
    specializations: number;
    hoursService: number;
  }> {
    const totalServices = await this.repository.count({ where: { isActive: true } });
    const available24h = await this.repository.count({
      where: { isActive: true, isAvailable24h: true },
    });

    return {
      patientsServed: 15000, // These would come from actual data
      medicalExperts: 50,
      specializations: totalServices,
      hoursService: available24h > 0 ? 24 : 12,
    };
  }

  /**
   * Get admin statistics
   */
  async getAdminStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    featured: number;
    available24h: number;
  }> {
    const total = await this.repository.count();
    const active = await this.repository.count({ where: { isActive: true } });
    const featured = await this.repository.count({ where: { isFeatured: true, isActive: true } });
    const available24h = await this.repository.count({ where: { isAvailable24h: true, isActive: true } });

    return {
      total,
      active,
      inactive: total - active,
      featured,
      available24h,
    };
  }
}
