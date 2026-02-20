import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';
import { User } from '@modules/auth/entities/user.entity';

/**
 * Campaign Status Enum
 */
export enum CampaignStatus {
  DRAFT = 'draft',
  SCHEDULED = 'scheduled',
  SENDING = 'sending',
  SENT = 'sent',
  FAILED = 'failed',
}

/**
 * Newsletter Campaign Entity
 * Represents an email campaign sent to newsletter subscribers
 */
@Entity('newsletter_campaigns')
export class NewsletterCampaign extends BaseEntity {
  @Column()
  subject: string;

  @Column({ name: 'preview_text', nullable: true })
  previewText: string;

  @Column('text')
  content: string;

  @Column({
    type: 'enum',
    enum: CampaignStatus,
    default: CampaignStatus.DRAFT,
  })
  status: CampaignStatus;

  @Column({ name: 'scheduled_at', type: 'timestamp', nullable: true })
  scheduledAt: Date | null;

  @Column({ name: 'sent_at', type: 'timestamp', nullable: true })
  sentAt: Date | null;

  @Column({ name: 'recipients_count', default: 0 })
  recipientsCount: number;

  @Column({ name: 'sent_count', default: 0 })
  sentCount: number;

  @Column({ name: 'failed_count', default: 0 })
  failedCount: number;

  @Column({ name: 'open_count', default: 0 })
  openCount: number;

  @Column({ name: 'click_count', default: 0 })
  clickCount: number;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdById: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  createdBy: User;

  @Column({ name: 'sent_by', type: 'uuid', nullable: true })
  sentById: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'sent_by' })
  sentBy: User;
}
