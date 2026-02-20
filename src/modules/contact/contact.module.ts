import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContactMessage } from './entities/contact-message.entity';
import { NewsletterSubscriber } from './entities/newsletter-subscriber.entity';
import { NewsletterCampaign } from './entities/newsletter-campaign.entity';
import { ContactService } from './contact.service';
import { NewsletterCampaignService } from './newsletter-campaign.service';
import {
  ContactController,
  AdminMessagesController,
  AdminNewsletterController,
  AdminCampaignController,
} from './contact.controller';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ContactMessage, NewsletterSubscriber, NewsletterCampaign]),
    NotificationsModule,
  ],
  controllers: [
    ContactController,
    AdminMessagesController,
    AdminNewsletterController,
    AdminCampaignController,
  ],
  providers: [ContactService, NewsletterCampaignService],
  exports: [ContactService, NewsletterCampaignService],
})
export class ContactModule {}
