import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';
import { User } from '@modules/auth/entities/user.entity';
import { NotificationType } from '@shared/enums';

/**
 * Notification Entity
 * Aligned with frontend AdminNotification type
 */
@Entity('notifications')
export class Notification extends BaseEntity {
  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({
    type: 'enum',
    enum: NotificationType,
    default: NotificationType.INFO,
  })
  type: NotificationType;

  @Column()
  title: string;

  @Column('text')
  message: string;

  @Column({ default: false })
  read: boolean;

  @Column({ name: 'action_url', nullable: true })
  actionUrl: string;

  @Column('jsonb', { nullable: true })
  metadata: Record<string, unknown>;
}
