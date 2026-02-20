import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';
import { Doctor } from '@modules/doctors/entities/doctor.entity';

/**
 * Department Entity
 * Aligned with frontend Department type
 */
@Entity('departments')
export class Department extends BaseEntity {
  @Column()
  name: string;

  @Column({ name: 'name_fr' })
  nameFr: string;

  @Column()
  category: string;

  @Column({ name: 'category_fr' })
  categoryFr: string;

  @Column('text')
  description: string;

  @Column('text', { name: 'description_fr' })
  descriptionFr: string;

  @Column()
  icon: string;

  @Column({ nullable: true })
  image: string;

  @Column('simple-array', { default: '' })
  features: string[];

  @Column('simple-array', { name: 'features_fr', default: '' })
  featuresFr: string[];

  @Column('jsonb', { nullable: true })
  stats: {
    specialists: number;
    procedures: number;
  };

  @Column({ name: 'is_emergency', default: false })
  isEmergency: boolean;

  @Column({ name: 'is_featured', default: false })
  isFeatured: boolean;

  @Column({ default: 0 })
  order: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @OneToMany(() => Doctor, (doctor) => doctor.department)
  doctors: Doctor[];
}
