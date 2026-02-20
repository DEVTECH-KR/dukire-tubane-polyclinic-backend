import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual, Between } from 'typeorm';

// Entities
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

// Enums
import {
  AppointmentStatus,
  ContactMessageStatus,
  SubscriberStatus,
  PartnershipApplicationStatus,
  NewsStatus,
} from '@shared/enums';

/**
 * Dashboard Service
 * Aggregates statistics from all modules for the admin dashboard
 */
@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Appointment)
    private appointmentRepo: Repository<Appointment>,
    @InjectRepository(ContactMessage)
    private messageRepo: Repository<ContactMessage>,
    @InjectRepository(NewsletterSubscriber)
    private subscriberRepo: Repository<NewsletterSubscriber>,
    @InjectRepository(Partner)
    private partnerRepo: Repository<Partner>,
    @InjectRepository(PartnershipApplication)
    private applicationRepo: Repository<PartnershipApplication>,
    @InjectRepository(NewsArticle)
    private newsRepo: Repository<NewsArticle>,
    @InjectRepository(Announcement)
    private announcementRepo: Repository<Announcement>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(Doctor)
    private doctorRepo: Repository<Doctor>,
    @InjectRepository(Service)
    private serviceRepo: Repository<Service>,
    @InjectRepository(Department)
    private departmentRepo: Repository<Department>,
    @InjectRepository(GalleryItem)
    private galleryRepo: Repository<GalleryItem>,
    @InjectRepository(Testimonial)
    private testimonialRepo: Repository<Testimonial>,
    @InjectRepository(FAQ)
    private faqRepo: Repository<FAQ>,
    @InjectRepository(AuditLog)
    private auditRepo: Repository<AuditLog>,
  ) {}

  /**
   * Get all dashboard statistics in a single call
   */
  async getStats() {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - 7);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    // Execute all queries in parallel for performance
    const [
      // Appointments
      totalAppointments,
      pendingAppointments,
      validatedAppointments,
      todayAppointments,
      thisWeekAppointments,
      lastMonthAppointments,

      // Messages
      totalMessages,
      unreadMessages,
      lastMonthMessages,

      // Newsletter
      totalSubscribers,
      activeSubscribers,
      thisMonthSubscribers,
      lastMonthSubscribers,

      // Partners
      totalPartners,
      activePartners,
      pendingApplications,
      lastMonthApplications,

      // News
      totalArticles,
      publishedArticles,
      draftArticles,
      thisMonthArticles,

      // Announcements
      totalAnnouncements,
      activeAnnouncements,

      // Users
      totalUsers,
      activeUsers,

      // Doctors
      totalDoctors,
      activeDoctors,
      availableDoctors,

      // Services
      totalServices,
      activeServices,
      featuredServices,

      // Departments
      totalDepartments,
      activeDepartments,

      // Gallery
      totalGalleryItems,
      activeGalleryItems,

      // Testimonials
      totalTestimonials,
      activeTestimonials,
      featuredTestimonials,

      // FAQ
      totalFaqs,
      activeFaqs,

      // Audit (recent activity count)
      todayAuditLogs,
    ] = await Promise.all([
      // Appointments
      this.appointmentRepo.count(),
      this.appointmentRepo.count({ where: { status: AppointmentStatus.PENDING } }),
      this.appointmentRepo.count({ where: { status: AppointmentStatus.VALIDATED } }),
      this.appointmentRepo.count({ where: { createdAt: MoreThanOrEqual(startOfToday) } }),
      this.appointmentRepo.count({ where: { createdAt: MoreThanOrEqual(startOfWeek) } }),
      this.appointmentRepo.count({ where: { createdAt: Between(startOfLastMonth, endOfLastMonth) } }),

      // Messages
      this.messageRepo.count(),
      this.messageRepo.count({ where: { status: ContactMessageStatus.UNREAD } }),
      this.messageRepo.count({ where: { createdAt: Between(startOfLastMonth, endOfLastMonth) } }),

      // Newsletter
      this.subscriberRepo.count(),
      this.subscriberRepo.count({ where: { status: SubscriberStatus.ACTIVE } }),
      this.subscriberRepo.count({ where: { createdAt: MoreThanOrEqual(startOfMonth) } }),
      this.subscriberRepo.count({ where: { createdAt: Between(startOfLastMonth, endOfLastMonth) } }),

      // Partners
      this.partnerRepo.count(),
      this.partnerRepo.count({ where: { isActive: true } }),
      this.applicationRepo.count({ where: { status: PartnershipApplicationStatus.PENDING } }),
      this.applicationRepo.count({ where: { createdAt: Between(startOfLastMonth, endOfLastMonth) } }),

      // News
      this.newsRepo.count(),
      this.newsRepo.count({ where: { status: NewsStatus.PUBLISHED } }),
      this.newsRepo.count({ where: { status: NewsStatus.DRAFT } }),
      this.newsRepo.count({ where: { createdAt: MoreThanOrEqual(startOfMonth) } }),

      // Announcements
      this.announcementRepo.count(),
      this.announcementRepo.count({ where: { active: true } }),

      // Users
      this.userRepo.count(),
      this.userRepo.count({ where: { isActive: true } }),

      // Doctors
      this.doctorRepo.count(),
      this.doctorRepo.count({ where: { isActive: true } }),
      this.doctorRepo.count({ where: { isAvailable: true } }),

      // Services
      this.serviceRepo.count(),
      this.serviceRepo.count({ where: { isActive: true } }),
      this.serviceRepo.count({ where: { isFeatured: true } }),

      // Departments
      this.departmentRepo.count(),
      this.departmentRepo.count({ where: { isActive: true } }),

      // Gallery
      this.galleryRepo.count(),
      this.galleryRepo.count({ where: { isActive: true } }),

      // Testimonials
      this.testimonialRepo.count(),
      this.testimonialRepo.count({ where: { isActive: true } }),
      this.testimonialRepo.count({ where: { isFeatured: true } }),

      // FAQ
      this.faqRepo.count(),
      this.faqRepo.count({ where: { isActive: true } }),

      // Audit
      this.auditRepo.count({ where: { timestamp: MoreThanOrEqual(startOfToday) } }),
    ]);

    // Calculate percentage changes
    const calculateChange = (current: number, previous: number): number => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return Math.round(((current - previous) / previous) * 100);
    };

    return {
      // Action required (urgent items)
      actionRequired: {
        pendingAppointments,
        unreadMessages,
        pendingApplications,
        draftArticles,
      },

      // Appointments stats
      appointments: {
        total: totalAppointments,
        pending: pendingAppointments,
        validated: validatedAppointments,
        today: todayAppointments,
        thisWeek: thisWeekAppointments,
        change: calculateChange(thisWeekAppointments, lastMonthAppointments / 4), // Compare to weekly average
      },

      // Messages stats
      messages: {
        total: totalMessages,
        unread: unreadMessages,
        change: calculateChange(totalMessages, lastMonthMessages),
      },

      // Newsletter stats
      newsletter: {
        total: totalSubscribers,
        active: activeSubscribers,
        thisMonth: thisMonthSubscribers,
        change: calculateChange(thisMonthSubscribers, lastMonthSubscribers),
      },

      // Partners stats
      partners: {
        total: totalPartners,
        active: activePartners,
        pendingApplications,
        change: calculateChange(pendingApplications, lastMonthApplications),
      },

      // News stats
      news: {
        total: totalArticles,
        published: publishedArticles,
        drafts: draftArticles,
        thisMonth: thisMonthArticles,
      },

      // Announcements stats
      announcements: {
        total: totalAnnouncements,
        active: activeAnnouncements,
      },

      // Users stats
      users: {
        total: totalUsers,
        active: activeUsers,
      },

      // Medical team stats
      doctors: {
        total: totalDoctors,
        active: activeDoctors,
        available: availableDoctors,
      },

      // Services stats
      services: {
        total: totalServices,
        active: activeServices,
        featured: featuredServices,
      },

      // Departments stats
      departments: {
        total: totalDepartments,
        active: activeDepartments,
      },

      // Content stats
      content: {
        gallery: {
          total: totalGalleryItems,
          active: activeGalleryItems,
        },
        testimonials: {
          total: totalTestimonials,
          active: activeTestimonials,
          featured: featuredTestimonials,
        },
        faq: {
          total: totalFaqs,
          active: activeFaqs,
        },
      },

      // Activity summary
      activity: {
        todayActions: todayAuditLogs,
      },

      // Timestamp
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Get recent activities from audit logs
   */
  async getRecentActivities(limit = 10) {
    const logs = await this.auditRepo.find({
      order: { timestamp: 'DESC' },
      take: limit,
      relations: ['user'],
    });

    return logs.map((log) => ({
      id: log.id,
      type: this.mapResourceToType(log.resource),
      action: log.action,
      title: this.formatActivityTitle(log),
      description: this.formatActivityDescription(log),
      timestamp: log.timestamp,
      user: log.user
        ? {
            id: log.user.id,
            name: `${log.user.firstName} ${log.user.lastName}`,
            avatar: log.user.avatar,
          }
        : {
            id: log.userId,
            name: log.userName,
            avatar: null,
          },
      resource: log.resource,
      resourceId: log.resourceId,
      details: log.details,
    }));
  }

  /**
   * Get chart data for appointments over time
   */
  async getAppointmentChartData(days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const appointments = await this.appointmentRepo
      .createQueryBuilder('appointment')
      .select("DATE(appointment.createdAt)", 'date')
      .addSelect('COUNT(*)', 'count')
      .where('appointment.createdAt >= :startDate', { startDate })
      .groupBy('DATE(appointment.createdAt)')
      .orderBy('date', 'ASC')
      .getRawMany();

    // Fill in missing dates with 0
    const result: { date: string; count: number }[] = [];
    const currentDate = new Date(startDate);
    const today = new Date();

    while (currentDate <= today) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const found = appointments.find((a) => a.date === dateStr);
      result.push({
        date: dateStr,
        count: found ? parseInt(found.count) : 0,
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return result;
  }

  /**
   * Get activity chart data
   */
  async getActivityChartData(days = 7) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const activities = await this.auditRepo
      .createQueryBuilder('audit')
      .select("DATE(audit.timestamp)", 'date')
      .addSelect('audit.action', 'action')
      .addSelect('COUNT(*)', 'count')
      .where('audit.timestamp >= :startDate', { startDate })
      .groupBy('DATE(audit.timestamp)')
      .addGroupBy('audit.action')
      .orderBy('date', 'ASC')
      .getRawMany();

    return activities;
  }

  // Helper methods
  private mapResourceToType(resource: string): string {
    const typeMap: Record<string, string> = {
      auth: 'auth',
      users: 'user',
      appointments: 'appointment',
      messages: 'message',
      news: 'news',
      announcements: 'announcement',
      partners: 'partner',
      'partnership-applications': 'partner',
      testimonials: 'testimonial',
      gallery: 'gallery',
      faq: 'faq',
      services: 'service',
      doctors: 'doctor',
      departments: 'department',
      settings: 'settings',
      newsletter: 'newsletter',
      campaigns: 'campaign',
    };
    return typeMap[resource] || 'other';
  }

  private formatActivityTitle(log: AuditLog): string {
    const actionLabels: Record<string, string> = {
      create: 'Création',
      update: 'Modification',
      delete: 'Suppression',
      login: 'Connexion',
      logout: 'Déconnexion',
      password_reset: 'Réinitialisation mot de passe',
      publish: 'Publication',
      unpublish: 'Dépublication',
      archive: 'Archivage',
      toggle_active: 'Activation/Désactivation',
      toggle_featured: 'Mise en avant',
    };

    const resourceLabels: Record<string, string> = {
      auth: 'Authentification',
      users: 'Utilisateur',
      appointments: 'Rendez-vous',
      messages: 'Message',
      news: 'Article',
      announcements: 'Annonce',
      partners: 'Partenaire',
      'partnership-applications': 'Demande partenariat',
      testimonials: 'Témoignage',
      gallery: 'Image galerie',
      faq: 'FAQ',
      services: 'Service',
      doctors: 'Médecin',
      departments: 'Département',
      settings: 'Paramètres',
      newsletter: 'Newsletter',
      campaigns: 'Campagne',
    };

    const action = actionLabels[log.action] || log.action;
    const resource = resourceLabels[log.resource] || log.resource;

    return `${action} - ${resource}`;
  }

  private formatActivityDescription(log: AuditLog): string {
    const details = log.details as Record<string, unknown> | null;

    if (!details) {
      return `Par ${log.userName}`;
    }

    // Extract meaningful info from details
    if (details.title) return String(details.title);
    if (details.name) return String(details.name);
    if (details.question) return String(details.question).substring(0, 50);
    if (details.subject) return String(details.subject);
    if (details.email) return String(details.email);
    if (details.message) return String(details.message).substring(0, 50);

    return `Par ${log.userName}`;
  }
}
