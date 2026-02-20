import { Entity, Column, BeforeInsert } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';
import { SubscriberStatus, SubscriberSource } from '@shared/enums';
import { v4 as uuidv4 } from 'uuid';

/**
 * Newsletter Subscriber Entity
 * Aligned with frontend NewsletterSubscriber type
 */
@Entity('newsletter_subscribers')
export class NewsletterSubscriber extends BaseEntity {
  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  name: string;

  @Column({
    type: 'enum',
    enum: SubscriberStatus,
    default: SubscriberStatus.ACTIVE,
  })
  status: SubscriberStatus;

  @Column({
    type: 'enum',
    enum: SubscriberSource,
    default: SubscriberSource.WEBSITE,
  })
  source: SubscriberSource;

  @Column({ name: 'subscribed_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  subscribedAt: Date;

  @Column({ name: 'unsubscribed_at', type: 'timestamp', nullable: true })
  unsubscribedAt: Date | null;

  @Column({ name: 'unsubscribe_token', unique: true, nullable: true })
  unsubscribeToken: string;

  @Column({ name: 'welcome_email_sent', default: false })
  welcomeEmailSent: boolean;

  @BeforeInsert()
  generateUnsubscribeToken() {
    if (!this.unsubscribeToken) {
      this.unsubscribeToken = uuidv4();
    }
  }
}
