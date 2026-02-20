import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';

import { BaseCrudService } from '@shared/services/base-crud.service';
import { Doctor } from './entities/doctor.entity';
import { DoctorFilterDto } from './dto';
import { PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';

@Injectable()
export class DoctorsService extends BaseCrudService<Doctor> {
  constructor(
    @InjectRepository(Doctor)
    repository: Repository<Doctor>,
  ) {
    super(repository);
  }

  /**
   * Find all doctors with filtering and pagination
   */
  async findAllWithFilters(filters: DoctorFilterDto): Promise<PaginatedResult<Doctor>> {
    const queryBuilder = this.repository.createQueryBuilder('doctor')
      .leftJoinAndSelect('doctor.department', 'department');

    // Apply search filter
    if (filters.search) {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(doctor.name) LIKE :search OR LOWER(doctor.specialty) LIKE :search OR LOWER(doctor.specialtyFr) LIKE :search OR LOWER(doctor.credentials) LIKE :search)',
        { search: searchTerm },
      );
    }

    // Apply department filter
    if (filters.departmentId) {
      queryBuilder.andWhere('doctor.departmentId = :departmentId', {
        departmentId: filters.departmentId,
      });
    }

    // Apply active status filter - isActive is a string ('true'/'false')
    if (filters.isActive !== undefined) {
      const isActiveBoolean = filters.isActive === 'true';
      queryBuilder.andWhere('doctor.isActive = :isActive', {
        isActive: isActiveBoolean,
      });
    }

    // Apply availability filter - isAvailable is a string ('true'/'false')
    if (filters.isAvailable !== undefined) {
      const isAvailableBoolean = filters.isAvailable === 'true';
      queryBuilder.andWhere('doctor.isAvailable = :isAvailable', {
        isAvailable: isAvailableBoolean,
      });
    }

    // Apply senior filter - isSenior is a string ('true'/'false')
    if (filters.isSenior !== undefined) {
      const isSeniorBoolean = filters.isSenior === 'true';
      queryBuilder.andWhere('doctor.isSenior = :isSenior', {
        isSenior: isSeniorBoolean,
      });
    }

    // Apply sorting
    const sortBy = filters.sortBy || 'order';
    const sortOrder = filters.sortOrder || 'ASC';
    
    // Validate sortBy field to prevent SQL injection
    const allowedSortFields = ['name', 'specialty', 'experience', 'rating', 'order', 'createdAt', 'updatedAt'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'order';
    
    queryBuilder.orderBy(`doctor.${safeSortBy}`, sortOrder);
    
    // Add secondary sort for consistency
    if (safeSortBy !== 'createdAt') {
      queryBuilder.addOrderBy('doctor.createdAt', 'DESC');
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
   * Find doctors by department
   */
  async findByDepartment(departmentId: string): Promise<Doctor[]> {
    return this.repository.find({
      where: { departmentId, isActive: true },
      relations: ['department'],
      order: { order: 'ASC' },
    });
  }

  /**
   * Search doctors by name
   */
  async search(query: string): Promise<Doctor[]> {
    return this.repository.find({
      where: [
        { name: ILike(`%${query}%`), isActive: true },
        { specialty: ILike(`%${query}%`), isActive: true },
        { specialtyFr: ILike(`%${query}%`), isActive: true },
      ],
      relations: ['department'],
      take: 10,
    });
  }

  /**
   * Find featured doctors (seniors with high rating)
   */
  async findFeatured(limit: number = 6): Promise<Doctor[]> {
    return this.repository.find({
      where: { isActive: true, isAvailable: true },
      relations: ['department'],
      order: { isSenior: 'DESC', rating: 'DESC', order: 'ASC' },
      take: limit,
    });
  }

  /**
   * Get admin statistics
   */
  async getAdminStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    available: number;
    unavailable: number;
    seniors: number;
    averageExperience: number;
    byDepartment: Record<string, number>;
  }> {
    const total = await this.repository.count();
    const active = await this.repository.count({ where: { isActive: true } });
    const available = await this.repository.count({ where: { isAvailable: true } });
    const seniors = await this.repository.count({ where: { isSenior: true } });

    // Get average experience
    const avgResult = await this.repository
      .createQueryBuilder('doctor')
      .select('AVG(doctor.experience)', 'averageExperience')
      .getRawOne();

    // Get counts by department
    const departmentStats = await this.repository
      .createQueryBuilder('doctor')
      .leftJoin('doctor.department', 'department')
      .select('department.nameFr', 'departmentName')
      .addSelect('COUNT(*)', 'count')
      .groupBy('department.id')
      .addGroupBy('department.nameFr')
      .getRawMany();

    const byDepartment: Record<string, number> = {};
    departmentStats.forEach((stat: { departmentName: string | null; count: string }) => {
      const name = stat.departmentName || 'Non assigné';
      byDepartment[name] = parseInt(stat.count, 10);
    });

    return {
      total,
      active,
      inactive: total - active,
      available,
      unavailable: total - available,
      seniors,
      averageExperience: parseFloat(avgResult.averageExperience) || 0,
      byDepartment,
    };
  }

  /**
   * Toggle availability status
   */
  async toggleAvailable(id: string): Promise<Doctor> {
    const doctor = await this.findById(id);
    doctor.isAvailable = !doctor.isAvailable;
    return this.repository.save(doctor);
  }
}
