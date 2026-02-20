import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';
import { GalleryCategory } from '@shared/enums';

/**
 * Gallery Item Entity
 * Aligned with frontend GalleryItem type
 */
@Entity('gallery_items')
export class GalleryItem extends BaseEntity {
  @Column()
  title: string;

  @Column({ name: 'title_fr' })
  titleFr: string;

  @Column('text', { nullable: true })
  description: string;

  @Column('text', { name: 'description_fr', nullable: true })
  descriptionFr: string;

  @Column()
  image: string;

  @Column({ nullable: true })
  thumbnail: string;

  @Column({
    type: 'enum',
    enum: GalleryCategory,
    default: GalleryCategory.FACILITIES,
  })
  category: GalleryCategory;

  @Column({ default: 0 })
  order: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;
}
