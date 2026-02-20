import { NotFoundException } from '@nestjs/common';
import { Repository, FindOptionsWhere, DeepPartial } from 'typeorm';
import { PaginationDto, PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';
import { BaseEntity } from '@shared/entities/base.entity';

/**
 * Base CRUD Service
 * Provides common CRUD operations for all entities
 */
export abstract class BaseCrudService<T extends BaseEntity> {
  constructor(protected readonly repository: Repository<T>) {}

  /**
   * Find all entities with pagination
   */
  async findAll(
    pagination: PaginationDto,
    where?: FindOptionsWhere<T>,
  ): Promise<PaginatedResult<T>> {
    const [items, total] = await this.repository.findAndCount({
      where,
      order: { order: 'ASC', createdAt: 'DESC' } as any,
      skip: pagination.skip,
      take: pagination.take,
    });

    return createPaginatedResult(items, total, pagination);
  }

  /**
   * Find all active entities (for public API)
   */
  async findAllActive(pagination?: PaginationDto): Promise<T[] | PaginatedResult<T>> {
    const where = { isActive: true } as unknown as FindOptionsWhere<T>;

    if (pagination) {
      return this.findAll(pagination, where);
    }

    return this.repository.find({
      where,
      order: { order: 'ASC', createdAt: 'DESC' } as any,
    });
  }

  /**
   * Find featured entities
   */
  async findFeatured(limit: number = 6): Promise<T[]> {
    return this.repository.find({
      where: { isActive: true, isFeatured: true } as unknown as FindOptionsWhere<T>,
      order: { order: 'ASC' } as any,
      take: limit,
    });
  }

  /**
   * Find entity by ID
   */
  async findById(id: string): Promise<T> {
    const entity = await this.repository.findOne({
      where: { id } as FindOptionsWhere<T>,
    });

    if (!entity) {
      throw new NotFoundException(`Ressource non trouvée`);
    }

    return entity;
  }

  /**
   * Create entity
   */
  async create(data: DeepPartial<T>): Promise<T> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  /**
   * Update entity
   */
  async update(id: string, data: DeepPartial<T>): Promise<T> {
    const entity = await this.findById(id);
    Object.assign(entity, data);
    return this.repository.save(entity);
  }

  /**
   * Delete entity
   */
  async delete(id: string): Promise<void> {
    const entity = await this.findById(id);
    await this.repository.remove(entity);
  }

  /**
   * Toggle active status
   */
  async toggleActive(id: string): Promise<T> {
    const entity = await this.findById(id);
    (entity as any).isActive = !(entity as any).isActive;
    return this.repository.save(entity);
  }

  /**
   * Count entities
   */
  async count(where?: FindOptionsWhere<T>): Promise<number> {
    return this.repository.count({ where });
  }
}
