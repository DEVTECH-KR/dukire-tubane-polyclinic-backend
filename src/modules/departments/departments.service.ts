import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { BaseCrudService } from '@shared/services/base-crud.service';
import { Department } from './entities/department.entity';
import { DepartmentFilterDto } from './dto';
import { PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';

// Service updated to support filtering

@Injectable()
export class DepartmentsService extends BaseCrudService<Department> {
  constructor(
    @InjectRepository(Department)
    repository: Repository<Department>,
  ) {
    super(repository);
  }

  /**
   * Find all departments with filtering and pagination
   */
  async findAllWithFilters(filters: DepartmentFilterDto): Promise<PaginatedResult<Department>> {
    const queryBuilder = this.repository.createQueryBuilder('department');

    // Apply search filter
    if (filters.search) {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(department.name) LIKE :search OR LOWER(department.nameFr) LIKE :search OR LOWER(department.description) LIKE :search OR LOWER(department.descriptionFr) LIKE :search)',
        { search: searchTerm },
      );
    }

    // Apply category filter
    if (filters.category) {
      queryBuilder.andWhere('department.category = :category', {
        category: filters.category,
      });
    }

    // Apply active status filter - isActive is a string ('true'/'false')
    if (filters.isActive !== undefined) {
      const isActiveBoolean = filters.isActive === 'true';
      queryBuilder.andWhere('department.isActive = :isActive', {
        isActive: isActiveBoolean,
      });
    }

    // Apply emergency filter - isEmergency is now a string ('true'/'false')
    if (filters.isEmergency !== undefined) {
      const isEmergencyBoolean = filters.isEmergency === 'true';
      queryBuilder.andWhere('department.isEmergency = :isEmergency', {
        isEmergency: isEmergencyBoolean,
      });
    }

    // Apply featured filter
    if (filters.isFeatured !== undefined) {
      const isFeaturedBoolean = filters.isFeatured === 'true';
      queryBuilder.andWhere('department.isFeatured = :isFeatured', {
        isFeatured: isFeaturedBoolean,
      });
    }

    // Apply sorting
    const sortBy = filters.sortBy || 'order';
    const sortOrder = filters.sortOrder || 'ASC';
    
    // Validate sortBy field to prevent SQL injection
    const allowedSortFields = ['nameFr', 'name', 'category', 'order', 'createdAt', 'updatedAt'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'order';
    
    queryBuilder.orderBy(`department.${safeSortBy}`, sortOrder);
    
    // Add secondary sort for consistency
    if (safeSortBy !== 'createdAt') {
      queryBuilder.addOrderBy('department.createdAt', 'DESC');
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
   * Find featured departments for the public front-office.
   * Returns departments marked as featured first, then fills with remaining
   * active departments up to the limit, all ordered by display order.
   */
  async findFeatured(limit: number = 6): Promise<Department[]> {
    return this.repository.find({
      where: { isActive: true, isFeatured: true },
      order: { order: 'ASC', createdAt: 'DESC' },
      take: limit,
    });
  }

  /**
   * Toggle the featured status of a department
   */
  async toggleFeatured(id: string): Promise<Department> {
    const department = await this.findById(id);
    department.isFeatured = !department.isFeatured;
    return this.repository.save(department);
  }

  /**
   * Get department statistics
   */
  async getStats(): Promise<{ specialists: number; procedures: number }> {
    const departments = await this.repository.find({
      where: { isActive: true },
    });

    let specialists = 0;
    let procedures = 0;

    departments.forEach((dept) => {
      if (dept.stats) {
        specialists += dept.stats.specialists || 0;
        procedures += dept.stats.procedures || 0;
      }
    });

    return { specialists, procedures };
  }
}
