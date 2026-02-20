import { Entity, Column, BeforeInsert } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';
import { NewsCategory, NewsPriority, NewsStatus } from '@shared/enums';
import { generateSlug } from '@common/utils/slug.util';

/**
 * News Article Entity
 * Aligned with frontend NewsArticle type
 */
@Entity('news_articles')
export class NewsArticle extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column({ name: 'title_fr' })
  titleFr: string;

  @Column({ name: 'title_en', nullable: true })
  titleEn: string;

  @Column('text', { name: 'excerpt_fr', nullable: true })
  excerptFr: string;

  @Column('text', { name: 'excerpt_en', nullable: true })
  excerptEn: string;

  @Column('text', { name: 'content_fr' })
  contentFr: string;

  @Column('text', { name: 'content_en', nullable: true })
  contentEn: string;

  @Column({
    type: 'enum',
    enum: NewsCategory,
    default: NewsCategory.ANNOUNCEMENT,
  })
  category: NewsCategory;

  @Column({
    type: 'enum',
    enum: NewsPriority,
    default: NewsPriority.MEDIUM,
  })
  priority: NewsPriority;

  @Column({
    type: 'enum',
    enum: NewsStatus,
    default: NewsStatus.DRAFT,
  })
  status: NewsStatus;

  @Column({ name: 'featured_image', nullable: true })
  featuredImage: string;

  @Column('simple-array', { default: '' })
  images: string[];

  @Column('jsonb', { nullable: true })
  author: {
    name: string;
    avatar?: string;
    role?: string;
  };

  @Column({ name: 'published_at', type: 'timestamp', nullable: true })
  publishedAt: Date;

  @Column({ name: 'read_time_minutes', type: 'int', default: 5 })
  readTimeMinutes: number;

  @Column({ default: false })
  featured: boolean;

  @Column('simple-array', { default: '' })
  tags: string[];

  @Column({ name: 'view_count', type: 'int', default: 0 })
  viewCount: number;

  @BeforeInsert()
  generateSlug() {
    if (!this.slug) {
      this.slug = generateSlug(this.titleFr);
    }
  }
}
