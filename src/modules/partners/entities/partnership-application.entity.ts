import { Entity, Column, BeforeInsert, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';
import { PartnerCategory, PartnershipApplicationStatus } from '@shared/enums';
import { Partner } from './partner.entity';

/**
 * Partnership Application Entity
 * Professional partnership request workflow with tracking
 */
@Entity('partnership_applications')
export class PartnershipApplication extends BaseEntity {
  // Reference number for tracking (e.g., PDT-2024-0001)
  @Column({ name: 'reference_number', unique: true })
  referenceNumber: string;

  // Link to activated Partner (null until activation)
  @Column({ name: 'partner_id', type: 'uuid', nullable: true })
  partnerId: string;

  @ManyToOne(() => Partner, { nullable: true })
  @JoinColumn({ name: 'partner_id' })
  partner: Partner;

  // Timestamp when the application was activated into a Partner
  @Column({ name: 'activated_at', type: 'timestamp', nullable: true })
  activatedAt: Date;

  // Organization Information
  @Column({ name: 'organization_name' })
  organizationName: string;

  @Column({
    type: 'enum',
    enum: PartnerCategory,
    default: PartnerCategory.OTHER,
  })
  category: PartnerCategory;

  @Column({ nullable: true })
  website: string;

  @Column({ nullable: true })
  address: string;

  @Column({ default: 'Burundi' })
  country: string;

  @Column({ name: 'organization_size', nullable: true })
  organizationSize: string; // "1-10", "11-50", "51-200", "200+"

  // Contact Person Information
  @Column({ name: 'contact_person' })
  contactPerson: string;

  @Column({ nullable: true })
  position: string; // Contact person's role/title

  @Column()
  email: string;

  @Column()
  phone: string;

  @Column({ name: 'preferred_contact_method', default: 'email' })
  preferredContactMethod: string; // "email", "phone", "both"

  // Partnership Details
  @Column('text')
  description: string;

  @Column('text', { name: 'partnership_goals' })
  partnershipGoals: string;

  @Column('text', { name: 'previous_collaborations', nullable: true })
  previousCollaborations: string;

  @Column({ name: 'expected_start_date', type: 'date', nullable: true })
  expectedStartDate: Date;

  // Status and Review
  @Column({
    type: 'enum',
    enum: PartnershipApplicationStatus,
    default: PartnershipApplicationStatus.PENDING,
  })
  status: PartnershipApplicationStatus;

  @Column('text', { nullable: true })
  notes: string; // Internal admin notes

  @Column({ name: 'rejection_reason', nullable: true })
  rejectionReason: string; // Predefined reason code

  @Column('text', { name: 'rejection_feedback', nullable: true })
  rejectionFeedback: string; // Detailed feedback for applicant

  @Column({ name: 'reviewed_at', type: 'timestamp', nullable: true })
  reviewedAt: Date;

  @Column({ name: 'reviewed_by', nullable: true })
  reviewedBy: string;

  // Generate reference number before insert
  @BeforeInsert()
  generateReferenceNumber() {
    if (!this.referenceNumber) {
      const year = new Date().getFullYear();
      const random = Math.floor(1000 + Math.random() * 9000);
      this.referenceNumber = `PDT-${year}-${random}`;
    }
  }
}
