import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

// Import all entities needed for dashboard stats
import { Appointment } from '@modules/appointments/entities/appointment.entity';
import { ContactMessage } from '@modules/contact/entities/contact-message.entity';
import { NewsletterSubscriber } from '@modules/contact/entities/newsletter-subscriber.entity';
import { Partner } from '@modules/partners/entities/partner.entity';
import { PartnershipApplication } from '@modules/partners/entities/partnership-application.entity';
import { NewsArticle } from '@modules/news/entities/news-article.entity';
import { Announcement } from '@modules/news/entities/announcement.entity';
import { User } from '@modules/auth/entities/user.entity';
import { Doctor } from '@modules/doctors/entities/doctor.entity';
import { Service } from '@modules/services/entities/service.entity';
import { Department } from '@modules/departments/entities/department.entity';
import { GalleryItem } from '@modules/gallery/entities/gallery-item.entity';
import { Testimonial } from '@modules/testimonials/entities/testimonial.entity';
import { FAQ } from '@modules/faq/entities/faq.entity';
import { AuditLog } from '@modules/audit/entities/audit-log.entity';

/**
 * Dashboard Module
 * Aggregates statistics from all modules for the admin dashboard
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Appointment,
      ContactMessage,
      NewsletterSubscriber,
      Partner,
      PartnershipApplication,
      NewsArticle,
      Announcement,
      User,
      Doctor,
      Service,
      Department,
      GalleryItem,
      Testimonial,
      FAQ,
      AuditLog,
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
