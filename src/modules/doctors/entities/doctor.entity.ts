import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';
import { Department } from '@modules/departments/entities/department.entity';

/**
 * Doctor/Staff Entity
 * Aligned with frontend Staff type
 */
@Entity('doctors')
export class Doctor extends BaseEntity {
  @Column()
  name: string;

  @Column()
  title: string;

  @Column({ name: 'title_fr' })
  titleFr: string;

  @Column()
  specialty: string;

  @Column({ name: 'specialty_fr' })
  specialtyFr: string;

  @Column()
  credentials: string;

  @Column({ type: 'int', default: 0 })
  experience: number;

  @Column()
  image: string;

  @Column({ name: 'department_id', nullable: true })
  departmentId: string;

  @ManyToOne(() => Department, (department) => department.doctors, {
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'department_id' })
  department: Department;

  @Column('text', { nullable: true })
  bio: string;

  @Column('text', { name: 'bio_fr', nullable: true })
  bioFr: string;

  @Column('jsonb', { nullable: true })
  education: {
    institution: string;
    degree: string;
    year?: number;
  }[];

  @Column('jsonb', { nullable: true })
  schedule: {
    day: string;
    dayFr: string;
    startTime: string;
    endTime: string;
    isClosed?: boolean;
  }[];

  @Column('jsonb', { name: 'social_links', nullable: true })
  socialLinks: {
    twitter?: string;
    facebook?: string;
    linkedin?: string;
    email?: string;
  };

  @Column('decimal', { precision: 2, scale: 1, nullable: true })
  rating: number;

  @Column({ name: 'total_reviews', default: 0 })
  totalReviews: number;

  @Column({ name: 'is_senior', default: false })
  isSenior: boolean;

  @Column({ name: 'is_available', default: true })
  isAvailable: boolean;

  @Column({ default: 0 })
  order: number;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;
}
