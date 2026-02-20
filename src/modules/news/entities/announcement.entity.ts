import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';
import { AnnouncementType } from '@shared/enums';

/**
 * Announcement Entity (Banner announcements)
 * Aligned with frontend Announcement type
 */
@Entity('announcements')
export class Announcement extends BaseEntity {
  @Column({ name: 'title_fr' })
  titleFr: string;

  @Column({ name: 'title_en', nullable: true })
  titleEn: string;

  @Column('text', { name: 'content_fr' })
  contentFr: string;

  @Column('text', { name: 'content_en', nullable: true })
  contentEn: string;

  @Column({
    type: 'enum',
    enum: AnnouncementType,
    default: AnnouncementType.INFO,
  })
  type: AnnouncementType;

  @Column({ nullable: true })
  icon: string;

  @Column({ name: 'start_date', type: 'date', nullable: true })
  startDate: Date | null;

  @Column({ name: 'end_date', type: 'date', nullable: true })
  endDate: Date | null;

  @Column({ default: true })
  active: boolean;

  @Column({ default: true })
  dismissible: boolean;

  @Column('jsonb', { nullable: true })
  link: {
    url: string;
    text: string;
  };
}
