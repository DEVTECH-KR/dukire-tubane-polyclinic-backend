import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { NotificationsGateway } from './notifications.gateway';
import { User } from '../auth/entities/user.entity';
import { NotificationType } from '@shared/enums';

/**
 * Admin Notification Service
 * Centralized service for sending real-time notifications to admin users
 * 
 * This service handles:
 * - Sending notifications to all admins
 * - Sending notifications to specific admin roles
 * - Categorized notification types for different events
 */
@Injectable()
export class AdminNotificationService {
  private readonly logger = new Logger(AdminNotificationService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly notificationsGateway: NotificationsGateway,
  ) {}

  /**
   * Get all active admin user IDs
   */
  private async getAllAdminIds(): Promise<string[]> {
    const admins = await this.userRepository.find({
      where: { isActive: true },
      select: ['id'],
    });
    return admins.map(admin => admin.id);
  }

  /**
   * Send notification to all admins
   */
  async notifyAllAdmins(notification: {
    type: NotificationType;
    title: string;
    message: string;
    actionUrl?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    try {
      const adminIds = await this.getAllAdminIds();
      
      if (adminIds.length === 0) {
        this.logger.warn('No active admins found to notify');
        return;
      }

      await this.notificationsGateway.sendToUsers(adminIds, notification);
      this.logger.log(`Notification sent to ${adminIds.length} admins: ${notification.title}`);
    } catch (error) {
      this.logger.error(`Failed to send notification to admins: ${error.message}`, error.stack);
    }
  }

  // ============================================
  // APPOINTMENT NOTIFICATIONS
  // ============================================

  /**
   * Notify admins of new appointment request
   */
  async notifyNewAppointment(appointment: {
    patientName: string;
    patientEmail: string;
    date: string;
    department?: string;
  }): Promise<void> {
    const formattedDate = new Date(appointment.date).toLocaleDateString('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });

    await this.notifyAllAdmins({
      type: NotificationType.INFO,
      title: 'Nouvelle demande de rendez-vous',
      message: `${appointment.patientName} a demandé un rendez-vous pour le ${formattedDate}${appointment.department ? ` (${appointment.department})` : ''}`,
      actionUrl: '/admin/appointment-requests',
      metadata: {
        patientEmail: appointment.patientEmail,
        date: appointment.date,
      },
    });
  }

  // ============================================
  // CONTACT MESSAGE NOTIFICATIONS
  // ============================================

  /**
   * Notify admins of new contact message
   */
  async notifyNewContactMessage(message: {
    name: string;
    email: string;
    subject: string;
    type?: string;
  }): Promise<void> {
    const typeLabel = message.type === 'quotation' ? 'Demande de devis' : 'Message';

    await this.notifyAllAdmins({
      type: NotificationType.INFO,
      title: `Nouveau ${typeLabel.toLowerCase()}`,
      message: `${message.name}: ${message.subject}`,
      actionUrl: '/admin/messages',
      metadata: {
        email: message.email,
        type: message.type,
      },
    });
  }

  // ============================================
  // PARTNERSHIP NOTIFICATIONS
  // ============================================

  /**
   * Notify admins of new partnership application
   */
  async notifyNewPartnershipApplication(application: {
    organizationName: string;
    contactName: string;
    email: string;
    category: string;
  }): Promise<void> {
    await this.notifyAllAdmins({
      type: NotificationType.INFO,
      title: 'Nouvelle demande de partenariat',
      message: `${application.organizationName} (${application.category}) a soumis une demande de partenariat`,
      actionUrl: '/admin/partners',
      metadata: {
        contactName: application.contactName,
        email: application.email,
      },
    });
  }

  // ============================================
  // NEWSLETTER NOTIFICATIONS
  // ============================================

  /**
   * Notify admins of new newsletter subscription
   */
  async notifyNewSubscription(subscriber: {
    email: string;
    name?: string;
  }): Promise<void> {
    await this.notifyAllAdmins({
      type: NotificationType.SUCCESS,
      title: 'Nouvel abonné newsletter',
      message: subscriber.name 
        ? `${subscriber.name} (${subscriber.email}) s'est abonné à la newsletter`
        : `${subscriber.email} s'est abonné à la newsletter`,
      actionUrl: '/admin/newsletter',
      metadata: {
        email: subscriber.email,
      },
    });
  }

  // ============================================
  // SYSTEM NOTIFICATIONS
  // ============================================

  /**
   * Send a system alert to all admins
   */
  async sendSystemAlert(alert: {
    title: string;
    message: string;
    severity: 'info' | 'warning' | 'error';
    actionUrl?: string;
  }): Promise<void> {
    const typeMap: Record<string, NotificationType> = {
      info: NotificationType.INFO,
      warning: NotificationType.WARNING,
      error: NotificationType.ERROR,
    };

    await this.notifyAllAdmins({
      type: typeMap[alert.severity] || NotificationType.INFO,
      title: alert.title,
      message: alert.message,
      actionUrl: alert.actionUrl,
    });
  }
}
