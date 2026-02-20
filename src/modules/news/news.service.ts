import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual, MoreThanOrEqual, ILike } from 'typeorm';

import { BaseCrudService } from '@shared/services/base-crud.service';
import { NewsArticle } from './entities/news-article.entity';
import { Announcement } from './entities/announcement.entity';
import { NewsCategory, NewsStatus, AnnouncementType } from '@shared/enums';
import { PaginationDto, PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';
import { NewsFilterDto, AnnouncementFilterDto } from './dto';

@Injectable()
export class NewsService extends BaseCrudService<NewsArticle> {
  constructor(
    @InjectRepository(NewsArticle)
    repository: Repository<NewsArticle>,
    @InjectRepository(Announcement)
    private readonly announcementRepository: Repository<Announcement>,
  ) {
    super(repository);
  }

  /**
   * Find all news articles with filtering (admin)
   */
  async findAllWithFilters(filters: NewsFilterDto): Promise<PaginatedResult<NewsArticle>> {
    const queryBuilder = this.repository.createQueryBuilder('news');

    // Apply search filter
    if (filters.search) {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(news.titleFr) LIKE :search OR LOWER(news.titleEn) LIKE :search OR LOWER(news.contentFr) LIKE :search OR LOWER(news.excerptFr) LIKE :search)',
        { search: searchTerm },
      );
    }

    // Apply category filter
    if (filters.category) {
      queryBuilder.andWhere('news.category = :category', { category: filters.category });
    }

    // Apply status filter
    if (filters.status) {
      queryBuilder.andWhere('news.status = :status', { status: filters.status });
    }

    // Apply priority filter
    if (filters.priority) {
      queryBuilder.andWhere('news.priority = :priority', { priority: filters.priority });
    }

    // Apply featured filter
    if (filters.featured !== undefined) {
      const featuredBoolean = filters.featured === 'true';
      queryBuilder.andWhere('news.featured = :featured', { featured: featuredBoolean });
    }

    // Apply tag filter (tags is stored as simple-array, comma-separated string)
    if (filters.tag) {
      queryBuilder.andWhere('news.tags LIKE :tag', { tag: `%${filters.tag}%` });
    }

    // Apply sorting
    const sortBy = filters.sortBy || 'createdAt';
    const sortOrder = filters.sortOrder || 'DESC';
    const allowedSortFields = ['titleFr', 'category', 'status', 'publishedAt', 'viewCount', 'createdAt', 'updatedAt'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    
    queryBuilder.orderBy(`news.${safeSortBy}`, sortOrder);

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    queryBuilder.skip(filters.skip).take(filters.take);

    const items = await queryBuilder.getMany();

    return createPaginatedResult(items, total, filters);
  }

  /**
   * Get admin statistics for news
   */
  async getAdminStats(): Promise<{
    total: number;
    published: number;
    drafts: number;
    archived: number;
    featured: number;
    totalViews: number;
    byCategory: Record<string, number>;
    byStatus: Record<string, number>;
  }> {
    const total = await this.repository.count();
    const published = await this.repository.count({ where: { status: NewsStatus.PUBLISHED } });
    const drafts = await this.repository.count({ where: { status: NewsStatus.DRAFT } });
    const archived = await this.repository.count({ where: { status: NewsStatus.ARCHIVED } });
    const featured = await this.repository.count({ where: { featured: true } });

    // Get total views
    const viewsResult = await this.repository
      .createQueryBuilder('news')
      .select('SUM(news.viewCount)', 'totalViews')
      .getRawOne();

    // Get counts by category
    const categoryStats = await this.repository
      .createQueryBuilder('news')
      .select('news.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .groupBy('news.category')
      .getRawMany();

    const byCategory: Record<string, number> = {};
    categoryStats.forEach((stat: { category: string; count: string }) => {
      byCategory[stat.category] = parseInt(stat.count, 10);
    });

    // Get counts by status
    const statusStats = await this.repository
      .createQueryBuilder('news')
      .select('news.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('news.status')
      .getRawMany();

    const byStatus: Record<string, number> = {};
    statusStats.forEach((stat: { status: string; count: string }) => {
      byStatus[stat.status] = parseInt(stat.count, 10);
    });

    return {
      total,
      published,
      drafts,
      archived,
      featured,
      totalViews: parseInt(viewsResult.totalViews, 10) || 0,
      byCategory,
      byStatus,
    };
  }

  /**
   * Toggle featured status
   */
  async toggleFeatured(id: string): Promise<NewsArticle> {
    const article = await this.findById(id);
    article.featured = !article.featured;
    return this.repository.save(article);
  }

  /**
   * Archive article
   */
  async archive(id: string): Promise<NewsArticle> {
    const article = await this.findById(id);
    article.status = NewsStatus.ARCHIVED;
    return this.repository.save(article);
  }

  /**
   * Find published articles with filters
   */
  async findPublished(
    pagination: PaginationDto,
    filters?: {
      category?: NewsCategory;
      tag?: string;
      search?: string;
    },
  ): Promise<PaginatedResult<NewsArticle>> {
    const query = this.repository
      .createQueryBuilder('n')
      .where('n.status = :status', { status: NewsStatus.PUBLISHED })
      .orderBy('n.publishedAt', 'DESC');

    if (filters?.category) {
      query.andWhere('n.category = :category', { category: filters.category });
    }

    if (filters?.tag) {
      // tags is stored as simple-array (comma-separated string), so use LIKE
      query.andWhere('n.tags LIKE :tag', { tag: `%${filters.tag}%` });
    }

    if (filters?.search) {
      query.andWhere(
        '(n.title_fr ILIKE :search OR n.title_en ILIKE :search OR n.content_fr ILIKE :search)',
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
   * Find article by slug (public)
   */
  async findBySlug(slug: string): Promise<NewsArticle> {
    const article = await this.repository.findOne({
      where: { slug, status: NewsStatus.PUBLISHED },
    });

    if (!article) {
      throw new NotFoundException('Article non trouvé');
    }

    // Increment view count
    article.viewCount++;
    await this.repository.save(article);

    return article;
  }

  /**
   * Find featured articles
   */
  async findFeatured(limit: number = 4): Promise<NewsArticle[]> {
    return this.repository.find({
      where: { featured: true, status: NewsStatus.PUBLISHED },
      order: { publishedAt: 'DESC' },
      take: limit,
    });
  }

  /**
   * Find latest articles
   */
  async findLatest(limit: number = 6): Promise<NewsArticle[]> {
    return this.repository.find({
      where: { status: NewsStatus.PUBLISHED },
      order: { publishedAt: 'DESC' },
      take: limit,
    });
  }

  /**
   * Find by category
   */
  async findByCategory(
    category: NewsCategory,
    pagination: PaginationDto,
  ): Promise<PaginatedResult<NewsArticle>> {
    return this.findPublished(pagination, { category });
  }

  /**
   * Find related articles
   */
  async findRelated(id: string, limit: number = 4): Promise<NewsArticle[]> {
    const article = await this.findById(id);

    // Build tag conditions for simple-array (comma-separated string)
    const tagConditions = article.tags
      .filter(tag => tag && tag.trim())
      .map((_, index) => `n.tags LIKE :tag${index}`)
      .join(' OR ');

    const tagParams: Record<string, string> = {};
    article.tags
      .filter(tag => tag && tag.trim())
      .forEach((tag, index) => {
        tagParams[`tag${index}`] = `%${tag}%`;
      });

    const query = this.repository
      .createQueryBuilder('n')
      .where('n.id != :id', { id })
      .andWhere('n.status = :status', { status: NewsStatus.PUBLISHED });

    // Add category or tags condition
    if (tagConditions) {
      query.andWhere(`(n.category = :category OR ${tagConditions})`, {
        category: article.category,
        ...tagParams,
      });
    } else {
      query.andWhere('n.category = :category', { category: article.category });
    }

    return query
      .orderBy('n.publishedAt', 'DESC')
      .take(limit)
      .getMany();
  }

  /**
   * Get all tags
   */
  async getAllTags(): Promise<string[]> {
    const articles = await this.repository.find({
      where: { status: NewsStatus.PUBLISHED },
      select: ['tags'],
    });

    const allTags = new Set<string>();
    articles.forEach((article) => {
      article.tags.forEach((tag) => allTags.add(tag));
    });

    return Array.from(allTags).sort();
  }

  /**
   * Get category counts
   */
  async getCategoryCounts(): Promise<{ category: NewsCategory; count: number }[]> {
    const result = await this.repository
      .createQueryBuilder('n')
      .select('n.category', 'category')
      .addSelect('COUNT(*)', 'count')
      .where('n.status = :status', { status: NewsStatus.PUBLISHED })
      .groupBy('n.category')
      .getRawMany();

    return result;
  }

  /**
   * Publish article
   */
  async publish(id: string): Promise<NewsArticle> {
    const article = await this.findById(id);
    article.status = NewsStatus.PUBLISHED;
    article.publishedAt = new Date();
    return this.repository.save(article);
  }

  /**
   * Unpublish article
   */
  async unpublish(id: string): Promise<NewsArticle> {
    const article = await this.findById(id);
    article.status = NewsStatus.DRAFT;
    return this.repository.save(article);
  }

  // ==================== Announcements ====================

  /**
   * Get active announcements
   */
  async getActiveAnnouncements(): Promise<Announcement[]> {
    const now = new Date();

    return this.announcementRepository.find({
      where: [
        {
          active: true,
          startDate: LessThanOrEqual(now),
          endDate: MoreThanOrEqual(now),
        },
      ],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Find all announcements with filtering (admin)
   */
  async findAllAnnouncementsWithFilters(filters: AnnouncementFilterDto): Promise<PaginatedResult<Announcement>> {
    const queryBuilder = this.announcementRepository.createQueryBuilder('announcement');

    // Apply search filter
    if (filters.search) {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(announcement.titleFr) LIKE :search OR LOWER(announcement.titleEn) LIKE :search OR LOWER(announcement.contentFr) LIKE :search)',
        { search: searchTerm },
      );
    }

    // Apply type filter
    if (filters.type) {
      queryBuilder.andWhere('announcement.type = :type', { type: filters.type });
    }

    // Apply active filter
    if (filters.active !== undefined) {
      const activeBoolean = filters.active === 'true';
      queryBuilder.andWhere('announcement.active = :active', { active: activeBoolean });
    }

    // Apply sorting
    const sortBy = filters.sortBy || 'createdAt';
    const sortOrder = filters.sortOrder || 'DESC';
    const allowedSortFields = ['titleFr', 'type', 'startDate', 'endDate', 'createdAt', 'updatedAt'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    
    queryBuilder.orderBy(`announcement.${safeSortBy}`, sortOrder);

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    queryBuilder.skip(filters.skip).take(filters.take);

    const items = await queryBuilder.getMany();

    return createPaginatedResult(items, total, filters);
  }

  /**
   * Get admin statistics for announcements
   */
  async getAnnouncementStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    byType: Record<string, number>;
  }> {
    const total = await this.announcementRepository.count();
    const active = await this.announcementRepository.count({ where: { active: true } });

    // Get counts by type
    const typeStats = await this.announcementRepository
      .createQueryBuilder('announcement')
      .select('announcement.type', 'type')
      .addSelect('COUNT(*)', 'count')
      .groupBy('announcement.type')
      .getRawMany();

    const byType: Record<string, number> = {};
    typeStats.forEach((stat: { type: string; count: string }) => {
      byType[stat.type] = parseInt(stat.count, 10);
    });

    return {
      total,
      active,
      inactive: total - active,
      byType,
    };
  }

  /**
   * Find announcement by ID
   */
  async findAnnouncementById(id: string): Promise<Announcement> {
    const announcement = await this.announcementRepository.findOne({ where: { id } });
    if (!announcement) {
      throw new NotFoundException('Annonce non trouvée');
    }
    return announcement;
  }

  /**
   * Create announcement
   */
  async createAnnouncement(data: Partial<Announcement>): Promise<Announcement> {
    const announcement = this.announcementRepository.create(data);
    return this.announcementRepository.save(announcement);
  }

  /**
   * Update announcement
   */
  async updateAnnouncement(id: string, data: Partial<Announcement>): Promise<Announcement> {
    const announcement = await this.announcementRepository.findOne({ where: { id } });
    if (!announcement) {
      throw new NotFoundException('Annonce non trouvée');
    }
    Object.assign(announcement, data);
    return this.announcementRepository.save(announcement);
  }

  /**
   * Delete announcement
   */
  async deleteAnnouncement(id: string): Promise<void> {
    const announcement = await this.announcementRepository.findOne({ where: { id } });
    if (!announcement) {
      throw new NotFoundException('Annonce non trouvée');
    }
    await this.announcementRepository.remove(announcement);
  }

  /**
   * Toggle announcement active status
   */
  async toggleAnnouncementActive(id: string): Promise<Announcement> {
    const announcement = await this.findAnnouncementById(id);
    announcement.active = !announcement.active;
    return this.announcementRepository.save(announcement);
  }
}
