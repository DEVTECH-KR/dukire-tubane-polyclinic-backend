import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';

/**
 * Testimonial Entity
 * Aligned with frontend Testimonial type
 */
@Entity('testimonials')
export class Testimonial extends BaseEntity {
  @Column()
  name: string;

  @Column()
  role: string;

  @Column({ name: 'role_fr' })
  roleFr: string;

  @Column({ nullable: true })
  image: string;

  @Column('text')
  content: string;

  @Column('text', { name: 'content_fr' })
  contentFr: string;

  @Column({ type: 'int', default: 5 })
  rating: number;

  @Column({ nullable: true })
  department: string;

  @Column({ type: 'date', nullable: true })
  date: Date;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'is_featured', default: false })
  isFeatured: boolean;

  @Column({ default: 0 })
  order: number;
}
