import { Entity, Column, BeforeInsert } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';
import { PartnerCategory, PartnershipTier, PartnershipStatus } from '@shared/enums';
import { generateSlug } from '@common/utils/slug.util';

/**
 * Partner Entity
 * Aligned with frontend Partner type
 */
@Entity('partners')
export class Partner extends BaseEntity {
  @Column()
  name: string;

  @Column({ unique: true })
  slug: string;

  @Column({ nullable: true })
  logo: string;

  @Column({ nullable: true })
  website: string;

  @Column({
    type: 'enum',
    enum: PartnerCategory,
    default: PartnerCategory.OTHER,
  })
  category: PartnerCategory;

  @Column({
    type: 'enum',
    enum: PartnershipTier,
    default: PartnershipTier.BRONZE,
  })
  tier: PartnershipTier;

  @Column({
    type: 'enum',
    enum: PartnershipStatus,
    default: PartnershipStatus.ACTIVE,
  })
  status: PartnershipStatus;

  @Column('text', { name: 'description_fr', nullable: true })
  descriptionFr: string;

  @Column('text', { name: 'description_en', nullable: true })
  descriptionEn: string;

  @Column({ name: 'partner_since', type: 'date', nullable: true })
  partnerSince: Date;

  @Column({ default: false })
  featured: boolean;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'contact_name', nullable: true })
  contactName: string;

  @Column({ name: 'contact_email', nullable: true })
  contactEmail: string;

  @Column({ name: 'contact_phone', nullable: true })
  contactPhone: string;

  @Column('simple-array', { default: '' })
  benefits: string[];

  @Column('jsonb', { nullable: true })
  testimonial: {
    quote: string;
    author: string;
    position: string;
  };

  @Column({ default: 0 })
  order: number;

  @BeforeInsert()
  generateSlug() {
    if (!this.slug) {
      this.slug = generateSlug(this.name);
    }
  }
}
