import { Entity, Column } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';
import { ContactMessageType, ContactMessageStatus } from '@shared/enums';

/**
 * Contact Message Entity
 * Aligned with frontend ContactMessage type
 */
@Entity('contact_messages')
export class ContactMessage extends BaseEntity {
  @Column()
  name: string;

  @Column()
  email: string;

  @Column({ nullable: true })
  phone: string;

  @Column()
  subject: string;

  @Column('text')
  message: string;

  @Column({
    type: 'enum',
    enum: ContactMessageType,
    default: ContactMessageType.GENERAL,
  })
  type: ContactMessageType;

  @Column({
    type: 'enum',
    enum: ContactMessageStatus,
    default: ContactMessageStatus.UNREAD,
  })
  status: ContactMessageStatus;

  @Column('text', { nullable: true })
  reply: string;

  @Column({ name: 'replied_at', type: 'timestamp', nullable: true })
  repliedAt: Date;

  @Column({ name: 'replied_by', nullable: true })
  repliedBy: string;
}
