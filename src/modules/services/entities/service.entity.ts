import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';
import { ServiceCategory } from '@shared/enums';

/**
 * Medical Service Entity
 * Aligned with frontend Service type
 */
@Entity('services')
export class Service extends BaseEntity {
  @Column()
  name: string;

  @Column({ name: 'name_fr' })
  nameFr: string;

  @Column('text')
  description: string;

  @Column('text', { name: 'description_fr' })
  descriptionFr: string;

  @Column()
  icon: string;

  @Column({
    type: 'enum',
    enum: ServiceCategory,
    default: ServiceCategory.PRIMARY_CARE,
  })
  category: ServiceCategory;

  @Column('simple-array', { default: '' })
  features: string[];

  @Column('simple-array', { name: 'features_fr', default: '' })
  featuresFr: string[];

  @Column({ nullable: true })
  image: string;

  @Column({ name: 'is_available_24h', default: false })
  isAvailable24h: boolean;

  @Column({ name: 'is_featured', default: false })
  isFeatured: boolean;

  @Column({ default: 0 })
  order: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;
}
