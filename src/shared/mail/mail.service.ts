import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { SettingsService } from '../../modules/settings/settings.service';

export interface MailOptions {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
}

/**
 * Email settings from database
 */
export interface EmailSettings {
  clinicName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  primaryColor: string;
  secondaryColor: string;
}

/**
 * Mail Service
 * Handles sending emails with templates using dynamic settings
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;
  private readonly fromEmail: string;
  private readonly fromName: string;
  private readonly frontendUrl: string;

  // Default settings fallback
  private readonly defaultEmailSettings: EmailSettings = {
    clinicName: 'Polyclinique Dukire Tubane',
    tagline: 'Votre santé, notre priorité',
    address: 'Carama, Gahahe — Burundi',
    phone: '+257 61 24 90 34',
    email: 'dukiretubane@gmail.com',
    primaryColor: '#0d5c63',
    secondaryColor: '#00a99d',
  };

  constructor(
    private readonly configService: ConfigService,
    @Inject(forwardRef(() => SettingsService))
    private readonly settingsService: SettingsService,
  ) {
    this.fromEmail = this.configService.get<string>('mail.from', 'noreply@dukiretubane.bi');
    this.fromName = this.configService.get<string>('mail.fromName', 'Polyclinique Dukire Tubane');
    this.frontendUrl = this.configService.get<string>('app.frontendUrl', 'http://localhost:5173');

    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('mail.host', 'smtp.example.com'),
      port: this.configService.get<number>('mail.port', 587),
      secure: this.configService.get<boolean>('mail.secure', false),
      auth: {
        user: this.configService.get<string>('mail.user', ''),
        pass: this.configService.get<string>('mail.password', ''),
      },
    });
  }

  /**
   * Get email settings from database
   */
  private async getEmailSettings(): Promise<EmailSettings> {
    try {
      const settings = await this.settingsService.getSettings();
      return {
        clinicName: settings.general?.clinicNameFr || settings.general?.clinicName || this.defaultEmailSettings.clinicName,
        tagline: settings.general?.taglineFr || settings.general?.tagline || this.defaultEmailSettings.tagline,
        address: settings.contact?.addressFr || settings.contact?.address || this.defaultEmailSettings.address,
        phone: settings.contact?.phone || this.defaultEmailSettings.phone,
        email: settings.contact?.email || this.defaultEmailSettings.email,
        primaryColor: settings.general?.primaryColor || this.defaultEmailSettings.primaryColor,
        secondaryColor: settings.general?.secondaryColor || this.defaultEmailSettings.secondaryColor,
      };
    } catch (error) {
      this.logger.warn(`Failed to load settings for email, using defaults: ${error.message}`);
      return this.defaultEmailSettings;
    }
  }

  /**
   * Send a generic email
   */
  async send(options: MailOptions): Promise<boolean> {
    try {
      await this.transporter.sendMail({
        from: `"${this.fromName}" <${this.fromEmail}>`,
        to: Array.isArray(options.to) ? options.to.join(', ') : options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
      });
      this.logger.log(`Email sent successfully to ${options.to}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send email: ${error.message}`, error.stack);
      return false;
    }
  }

  /**
   * Send password reset email
   */
  async sendPasswordReset(email: string, token: string, firstName: string): Promise<boolean> {
    const resetUrl = `${this.frontendUrl}/admin/reset-password?token=${token}`;
    const settings = await this.getEmailSettings();
    
    const html = await this.buildEmailHtml(
      'Réinitialisation de mot de passe',
      `
        <p>Bonjour ${firstName},</p>
        <p>Vous avez demandé la réinitialisation de votre mot de passe pour votre compte ${settings.clinicName}.</p>
        <p>Cliquez sur le bouton ci-dessous pour créer un nouveau mot de passe:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" style="background-color: ${settings.secondaryColor}; color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold;">
            Réinitialiser le mot de passe
          </a>
        </div>
        <p><strong>Ce lien expirera dans 5 minutes.</strong></p>
        <p>Si vous n'avez pas demandé cette réinitialisation, vous pouvez ignorer cet email.</p>
      `,
    );

    return this.send({
      to: email,
      subject: `Réinitialisation de mot de passe - ${settings.clinicName}`,
      html,
    });
  }

  /**
   * Send 2FA enabled confirmation
   */
  async send2FAEnabled(email: string, firstName: string): Promise<boolean> {
    const settings = await this.getEmailSettings();
    
    const html = await this.buildEmailHtml(
      'Authentification à deux facteurs activée',
      `
        <p>Bonjour ${firstName},</p>
        <p>L'authentification à deux facteurs a été activée avec succès sur votre compte.</p>
        <p>À partir de maintenant, vous devrez entrer un code de vérification à chaque connexion.</p>
        <p>Si vous n'avez pas effectué cette action, veuillez contacter immédiatement l'administrateur.</p>
      `,
    );

    return this.send({
      to: email,
      subject: `2FA activée - ${settings.clinicName}`,
      html,
    });
  }

  /**
   * Send new appointment notification to admin
   */
  async sendNewAppointmentNotification(
    adminEmail: string,
    appointment: {
      patientName: string;
      patientEmail: string;
      patientPhone: string;
      date: string;
      time?: string;
      department: string;
    },
  ): Promise<boolean> {
    const settings = await this.getEmailSettings();
    
    const html = await this.buildEmailHtml(
      'Nouvelle demande de rendez-vous',
      `
        <p>Une nouvelle demande de rendez-vous a été soumise:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Patient:</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee;">${appointment.patientName}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Email:</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee;">${appointment.patientEmail}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Téléphone:</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee;">${appointment.patientPhone}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Service:</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee;">${appointment.department}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Date souhaitée:</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee;">${appointment.date}${appointment.time ? ` à ${appointment.time}` : ''}</td>
          </tr>
        </table>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${this.frontendUrl}/admin/appointment-requests" style="background-color: ${settings.secondaryColor}; color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold;">
            Voir la demande
          </a>
        </div>
      `,
    );

    return this.send({
      to: adminEmail,
      subject: `Nouvelle demande de rendez-vous - ${settings.clinicName}`,
      html,
    });
  }

  /**
   * Send appointment submission acknowledgment email to patient
   */
  async sendAppointmentSubmissionAcknowledgment(
    patientEmail: string,
    appointment: {
      patientName: string;
      date: string;
      department?: string;
      doctor?: string;
    },
  ): Promise<boolean> {
    const settings = await this.getEmailSettings();
    
    const formattedDate = new Date(appointment.date).toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const html = await this.buildEmailHtml(
      'Demande de rendez-vous reçue',
      `
        <div style="text-align: center; margin-bottom: 30px;">
          <div style="width: 80px; height: 80px; background-color: ${settings.secondaryColor}; border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center;">
            <span style="font-size: 40px; color: white;">📋</span>
          </div>
          <h2 style="color: ${settings.primaryColor}; margin: 0;">Demande Reçue</h2>
        </div>
        
        <p>Bonjour <strong>${appointment.patientName}</strong>,</p>
        
        <p>Nous avons bien reçu votre demande de rendez-vous à la <strong>${settings.clinicName}</strong> et nous vous remercions de votre confiance.</p>
        
        <div style="background-color: #f8f9fa; border-radius: 12px; padding: 25px; margin: 25px 0; border-left: 4px solid ${settings.secondaryColor};">
          <h3 style="margin: 0 0 15px 0; color: ${settings.primaryColor};">📅 Récapitulatif de votre demande</h3>
          <table style="width: 100%;">
            <tr>
              <td style="padding: 8px 0; color: #666; width: 40%;">Date souhaitée:</td>
              <td style="padding: 8px 0; font-weight: 600;">${formattedDate}</td>
            </tr>
            ${appointment.department ? `
            <tr>
              <td style="padding: 8px 0; color: #666;">Service:</td>
              <td style="padding: 8px 0; font-weight: 600;">${appointment.department}</td>
            </tr>
            ` : ''}
            ${appointment.doctor ? `
            <tr>
              <td style="padding: 8px 0; color: #666;">Médecin souhaité:</td>
              <td style="padding: 8px 0; font-weight: 600;">Dr. ${appointment.doctor}</td>
            </tr>
            ` : ''}
          </table>
        </div>

        <div style="background-color: #eff6ff; border-radius: 12px; padding: 20px; margin: 25px 0;">
          <h4 style="margin: 0 0 10px 0; color: ${settings.primaryColor};">⏳ Prochaines étapes</h4>
          <ol style="margin: 0; padding-left: 20px; color: #374151;">
            <li style="margin-bottom: 8px;">Notre équipe va examiner votre demande</li>
            <li style="margin-bottom: 8px;">Vous recevrez une confirmation par email sous <strong>24 à 48 heures ouvrables</strong></li>
            <li style="margin-bottom: 8px;">En cas de besoin, nous vous contacterons pour ajuster la date ou l'heure</li>
          </ol>
        </div>

        <div style="background-color: #fef3c7; border-radius: 8px; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #92400e;">
            <strong>⚠️ Important:</strong> Cette demande n'est pas encore confirmée. Veuillez attendre notre email de confirmation avant de vous présenter à la clinique.
          </p>
        </div>

        <p style="color: #666;">En cas d'urgence médicale, veuillez appeler directement notre service au <strong>${settings.phone}</strong> ou vous rendre aux urgences les plus proches.</p>

        <p>Cordialement,</p>
        <p><strong>L'équipe de la ${settings.clinicName}</strong></p>
      `,
    );

    return this.send({
      to: patientEmail,
      subject: `📋 Demande de rendez-vous reçue - ${settings.clinicName}`,
      html,
    });
  }

  /**
   * Send appointment confirmation email to patient (when validated)
   */
  async sendAppointmentConfirmation(
    patientEmail: string,
    appointment: {
      patientName: string;
      date: string;
      time?: string;
      department?: string;
      doctor?: string;
      notes?: string;
    },
  ): Promise<boolean> {
    const settings = await this.getEmailSettings();
    
    const formattedDate = new Date(appointment.date).toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const html = await this.buildEmailHtml(
      'Votre rendez-vous est confirmé',
      `
        <div style="text-align: center; margin-bottom: 30px;">
          <div style="width: 80px; height: 80px; background-color: #10b981; border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center;">
            <span style="font-size: 40px; color: white;">✓</span>
          </div>
          <h2 style="color: #10b981; margin: 0;">Rendez-vous Confirmé</h2>
        </div>
        
        <p>Bonjour <strong>${appointment.patientName}</strong>,</p>
        
        <p>Nous avons le plaisir de vous confirmer votre rendez-vous à la <strong>${settings.clinicName}</strong>.</p>
        
        <div style="background-color: #f8f9fa; border-radius: 12px; padding: 25px; margin: 25px 0; border-left: 4px solid ${settings.secondaryColor};">
          <h3 style="margin: 0 0 15px 0; color: ${settings.primaryColor};">📅 Détails du rendez-vous</h3>
          <table style="width: 100%;">
            <tr>
              <td style="padding: 8px 0; color: #666; width: 40%;">Date:</td>
              <td style="padding: 8px 0; font-weight: 600;">${formattedDate}</td>
            </tr>
            ${appointment.time ? `
            <tr>
              <td style="padding: 8px 0; color: #666;">Heure:</td>
              <td style="padding: 8px 0; font-weight: 600;">${appointment.time}</td>
            </tr>
            ` : ''}
            ${appointment.department ? `
            <tr>
              <td style="padding: 8px 0; color: #666;">Service:</td>
              <td style="padding: 8px 0; font-weight: 600;">${appointment.department}</td>
            </tr>
            ` : ''}
            ${appointment.doctor ? `
            <tr>
              <td style="padding: 8px 0; color: #666;">Médecin:</td>
              <td style="padding: 8px 0; font-weight: 600;">Dr. ${appointment.doctor}</td>
            </tr>
            ` : ''}
          </table>
        </div>

        ${appointment.notes ? `
        <div style="background-color: #fef3c7; border-radius: 8px; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #92400e;"><strong>📝 Note:</strong> ${appointment.notes}</p>
        </div>
        ` : ''}

        <div style="background-color: #eff6ff; border-radius: 8px; padding: 20px; margin: 25px 0;">
          <h4 style="margin: 0 0 10px 0; color: ${settings.primaryColor};">📋 À apporter le jour du rendez-vous:</h4>
          <ul style="margin: 0; padding-left: 20px; color: #374151;">
            <li>Votre pièce d'identité</li>
            <li>Votre carte d'assurance maladie (si applicable)</li>
            <li>Vos ordonnances et résultats d'examens récents</li>
            <li>La liste de vos médicaments actuels</li>
          </ul>
        </div>

        <p style="color: #666;">Nous vous recommandons d'arriver <strong>15 minutes avant</strong> l'heure de votre rendez-vous.</p>

        <p style="color: #666;">Si vous devez annuler ou reporter votre rendez-vous, merci de nous prévenir au moins 24 heures à l'avance en nous contactant au <strong>${settings.phone}</strong>.</p>

        <p>À bientôt,</p>
        <p><strong>L'équipe de la ${settings.clinicName}</strong></p>
      `,
    );

    return this.send({
      to: patientEmail,
      subject: `✅ Rendez-vous confirmé - ${formattedDate} - ${settings.clinicName}`,
      html,
    });
  }

  /**
   * Send appointment rejection email to patient
   */
  async sendAppointmentRejection(
    patientEmail: string,
    appointment: {
      patientName: string;
      date: string;
      department?: string;
      reason: string;
    },
  ): Promise<boolean> {
    const settings = await this.getEmailSettings();
    
    const formattedDate = new Date(appointment.date).toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const html = await this.buildEmailHtml(
      'Concernant votre demande de rendez-vous',
      `
        <p>Bonjour <strong>${appointment.patientName}</strong>,</p>
        
        <p>Nous avons bien reçu votre demande de rendez-vous pour le <strong>${formattedDate}</strong>${appointment.department ? ` au service <strong>${appointment.department}</strong>` : ''}.</p>
        
        <p>Après examen de votre demande, nous sommes au regret de vous informer que nous ne sommes pas en mesure de confirmer ce rendez-vous.</p>

        <div style="background-color: #fef2f2; border-radius: 12px; padding: 20px; margin: 25px 0; border-left: 4px solid #ef4444;">
          <h4 style="margin: 0 0 10px 0; color: #991b1b;">📋 Motif:</h4>
          <p style="margin: 0; color: #7f1d1d;">${appointment.reason}</p>
        </div>

        <div style="background-color: #f0fdf4; border-radius: 12px; padding: 20px; margin: 25px 0;">
          <h4 style="margin: 0 0 10px 0; color: #166534;">💡 Que faire maintenant?</h4>
          <ul style="margin: 0; padding-left: 20px; color: #374151;">
            <li>Vous pouvez soumettre une nouvelle demande avec une date différente</li>
            <li>Contactez-nous par téléphone au <strong>${settings.phone}</strong> pour discuter des alternatives</li>
            <li>Envoyez-nous un email à <strong>${settings.email}</strong> pour plus d'informations</li>
          </ul>
        </div>

        <p>Nous restons à votre disposition pour toute question et nous nous excusons pour tout inconvénient que cela pourrait causer.</p>

        <div style="text-align: center; margin: 30px 0;">
          <a href="${this.frontendUrl}/rendez-vous" style="background-color: ${settings.secondaryColor}; color: white; padding: 14px 35px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Prendre un nouveau rendez-vous
          </a>
        </div>

        <p>Cordialement,</p>
        <p><strong>L'équipe de la ${settings.clinicName}</strong></p>
      `,
    );

    return this.send({
      to: patientEmail,
      subject: `Concernant votre demande de rendez-vous - ${settings.clinicName}`,
      html,
    });
  }

  /**
   * Send appointment cancellation email to patient
   */
  async sendAppointmentCancellation(
    patientEmail: string,
    appointment: {
      patientName: string;
      date: string;
      department?: string;
      reason?: string;
    },
  ): Promise<boolean> {
    const settings = await this.getEmailSettings();
    
    const formattedDate = new Date(appointment.date).toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const html = await this.buildEmailHtml(
      'Annulation de votre rendez-vous',
      `
        <p>Bonjour <strong>${appointment.patientName}</strong>,</p>
        
        <p>Nous vous informons que votre rendez-vous prévu le <strong>${formattedDate}</strong>${appointment.department ? ` au service <strong>${appointment.department}</strong>` : ''} a été annulé.</p>

        ${appointment.reason ? `
        <div style="background-color: #f3f4f6; border-radius: 12px; padding: 20px; margin: 25px 0; border-left: 4px solid #6b7280;">
          <h4 style="margin: 0 0 10px 0; color: #374151;">📋 Motif de l'annulation:</h4>
          <p style="margin: 0; color: #4b5563;">${appointment.reason}</p>
        </div>
        ` : ''}

        <p>Si vous souhaitez reprogrammer votre rendez-vous, vous pouvez:</p>
        <ul style="color: #374151;">
          <li>Utiliser notre formulaire en ligne</li>
          <li>Nous appeler au <strong>${settings.phone}</strong></li>
          <li>Nous envoyer un email à <strong>${settings.email}</strong></li>
        </ul>

        <div style="text-align: center; margin: 30px 0;">
          <a href="${this.frontendUrl}/rendez-vous" style="background-color: ${settings.secondaryColor}; color: white; padding: 14px 35px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Prendre un nouveau rendez-vous
          </a>
        </div>

        <p>Nous nous excusons pour tout inconvénient et restons à votre disposition.</p>

        <p>Cordialement,</p>
        <p><strong>L'équipe de la ${settings.clinicName}</strong></p>
      `,
    );

    return this.send({
      to: patientEmail,
      subject: `Annulation de rendez-vous - ${settings.clinicName}`,
      html,
    });
  }

  /**
   * Send contact form auto-reply
   */
  async sendContactAutoReply(email: string, name: string): Promise<boolean> {
    const settings = await this.getEmailSettings();
    
    const html = await this.buildEmailHtml(
      'Nous avons bien reçu votre message',
      `
        <p>Bonjour ${name},</p>
        <p>Nous avons bien reçu votre message et nous vous remercions de nous avoir contactés.</p>
        <p>Notre équipe traitera votre demande dans les plus brefs délais et vous répondra sous 24 à 48 heures ouvrables.</p>
        <p>En cas d'urgence médicale, veuillez appeler directement notre service d'urgence au <strong>${settings.phone}</strong>.</p>
        <p>Cordialement,</p>
        <p><strong>L'équipe de la ${settings.clinicName}</strong></p>
      `,
    );

    return this.send({
      to: email,
      subject: `Message reçu - ${settings.clinicName}`,
      html,
    });
  }

  // ==================== Partnership Application Emails ====================

  /**
   * Send partnership application submission confirmation to applicant
   */
  async sendPartnershipSubmissionConfirmation(
    email: string,
    data: {
      contactPerson: string;
      organizationName: string;
      referenceNumber: string;
      category: string;
    },
  ): Promise<boolean> {
    const settings = await this.getEmailSettings();
    
    const categoryLabels: Record<string, string> = {
      healthcare: 'Organisation de santé',
      insurance: 'Compagnie d\'assurance',
      pharmaceutical: 'Industrie pharmaceutique',
      equipment: 'Fournisseur d\'équipements médicaux',
      ngo: 'ONG / Association',
      academic: 'Institution académique',
      government: 'Organisme gouvernemental',
      corporate: 'Entreprise privée',
      other: 'Autre',
    };

    const html = await this.buildEmailHtml(
      'Demande de partenariat reçue',
      `
        <p>Bonjour ${data.contactPerson},</p>
        <p>Nous avons bien reçu votre demande de partenariat pour <strong>${data.organizationName}</strong> et nous vous remercions de l'intérêt que vous portez à la ${settings.clinicName}.</p>
        
        <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 20px; margin: 20px 0;">
          <p style="margin: 0 0 10px 0; font-weight: bold; color: #166534;">Numéro de référence</p>
          <p style="margin: 0; font-size: 24px; font-weight: bold; color: ${settings.primaryColor}; letter-spacing: 2px;">${data.referenceNumber}</p>
          <p style="margin: 10px 0 0 0; font-size: 12px; color: #666;">Conservez ce numéro pour le suivi de votre demande.</p>
        </div>
        
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; width: 40%;">Organisation:</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee;">${data.organizationName}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Catégorie:</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee;">${categoryLabels[data.category] || data.category}</td>
          </tr>
        </table>
        
        <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; font-weight: bold; color: #92400e;">Prochaines étapes</p>
          <p style="margin: 10px 0 0 0; color: #78350f;">Notre équipe examinera votre demande dans un délai de <strong>5 à 7 jours ouvrables</strong>. Vous recevrez une notification par email dès qu'une décision sera prise.</p>
        </div>
        
        <p>Pour toute question concernant votre demande, n'hésitez pas à nous contacter au <strong>${settings.phone}</strong> ou par email à <strong>${settings.email}</strong> en mentionnant votre numéro de référence.</p>
        <p>Cordialement,</p>
        <p><strong>L'équipe Partenariats<br>${settings.clinicName}</strong></p>
      `,
    );

    return this.send({
      to: email,
      subject: `Demande de partenariat reçue - ${data.referenceNumber}`,
      html,
    });
  }

  /**
   * Send partnership application approval notification to applicant
   */
  async sendPartnershipApprovalNotification(
    email: string,
    data: {
      contactPerson: string;
      organizationName: string;
      referenceNumber: string;
      notes?: string;
    },
  ): Promise<boolean> {
    const settings = await this.getEmailSettings();
    
    const html = await this.buildEmailHtml(
      'Demande de partenariat approuvée',
      `
        <p>Bonjour ${data.contactPerson},</p>
        <p>Nous avons le plaisir de vous informer que votre demande de partenariat pour <strong>${data.organizationName}</strong> a été <span style="color: #16a34a; font-weight: bold;">approuvée</span>.</p>
        
        <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
          <p style="margin: 0; font-size: 18px; color: #166534;">
            <span style="font-size: 32px;">&#10003;</span><br>
            Félicitations !
          </p>
          <p style="margin: 10px 0 0 0; color: #166534;">Référence: <strong>${data.referenceNumber}</strong></p>
        </div>
        
        ${data.notes ? `
        <div style="background-color: #f8fafc; border-radius: 8px; padding: 15px; margin: 20px 0;">
          <p style="margin: 0 0 10px 0; font-weight: bold; color: #475569;">Message de notre équipe:</p>
          <p style="margin: 0; color: #64748b; font-style: italic;">${data.notes}</p>
        </div>
        ` : ''}
        
        <h3 style="color: ${settings.primaryColor}; margin: 25px 0 15px 0;">Prochaines étapes</h3>
        <ol style="color: #333; line-height: 1.8;">
          <li>Un membre de notre équipe partenariats vous contactera sous 48 heures pour discuter des modalités du partenariat.</li>
          <li>Nous vous enverrons les documents nécessaires à la formalisation du partenariat.</li>
          <li>Une réunion de lancement sera organisée pour définir les objectifs communs.</li>
        </ol>
        
        <p>Nous sommes ravis de vous compter parmi nos partenaires et nous nous réjouissons de cette collaboration.</p>
        <p>Cordialement,</p>
        <p><strong>L'équipe Partenariats<br>${settings.clinicName}</strong></p>
      `,
    );

    return this.send({
      to: email,
      subject: `Partenariat approuvé - ${data.organizationName}`,
      html,
    });
  }

  /**
   * Send partnership application rejection notification to applicant
   * Following best practices: under 200 words, constructive, leaves door open
   */
  async sendPartnershipRejectionNotification(
    email: string,
    data: {
      contactPerson: string;
      organizationName: string;
      referenceNumber: string;
      rejectionReason?: string;
      rejectionFeedback?: string;
    },
  ): Promise<boolean> {
    const settings = await this.getEmailSettings();
    
    const reasonLabels: Record<string, string> = {
      scope_mismatch: 'Les objectifs de partenariat ne correspondent pas à nos priorités actuelles',
      incomplete_information: 'Des informations essentielles manquaient dans la demande',
      capacity_constraints: 'Nous avons atteint notre capacité maximale de partenariats pour cette période',
      geographic_limitations: 'La zone géographique ne correspond pas à notre périmètre d\'action actuel',
      other: 'Après examen approfondi de votre demande',
    };

    const reasonText = data.rejectionReason 
      ? reasonLabels[data.rejectionReason] || data.rejectionReason
      : 'Après examen approfondi de votre demande';

    const html = await this.buildEmailHtml(
      'Réponse à votre demande de partenariat',
      `
        <p>Bonjour ${data.contactPerson},</p>
        <p>Nous vous remercions pour l'intérêt porté à la ${settings.clinicName} et pour le temps consacré à votre demande de partenariat pour <strong>${data.organizationName}</strong>.</p>
        
        <p>${reasonText}, nous ne sommes malheureusement pas en mesure de donner une suite favorable à votre demande à ce stade.</p>
        
        ${data.rejectionFeedback ? `
        <div style="background-color: #f8fafc; border-left: 4px solid #64748b; padding: 15px; margin: 20px 0;">
          <p style="margin: 0 0 10px 0; font-weight: bold; color: #475569;">Retour de notre équipe:</p>
          <p style="margin: 0; color: #64748b;">${data.rejectionFeedback}</p>
        </div>
        ` : ''}
        
        <p>Cette décision ne remet pas en cause la qualité de votre organisation. Nous vous encourageons à soumettre une nouvelle demande à l'avenir si votre situation ou nos besoins évoluent.</p>
        
        <p style="color: #666; font-size: 13px;">Référence: ${data.referenceNumber}</p>
        
        <p>Nous vous souhaitons plein succès dans vos projets.</p>
        <p>Cordialement,</p>
        <p><strong>L'équipe Partenariats<br>${settings.clinicName}</strong></p>
      `,
    );

    return this.send({
      to: email,
      subject: `Réponse à votre demande de partenariat - ${data.referenceNumber}`,
      html,
    });
  }

  /**
   * Send new partnership application notification to admin
   */
  async sendNewPartnershipApplicationAdmin(
    adminEmail: string,
    data: {
      organizationName: string;
      contactPerson: string;
      email: string;
      phone: string;
      category: string;
      referenceNumber: string;
      description: string;
    },
  ): Promise<boolean> {
    const settings = await this.getEmailSettings();
    
    const categoryLabels: Record<string, string> = {
      healthcare: 'Organisation de santé',
      insurance: 'Compagnie d\'assurance',
      pharmaceutical: 'Industrie pharmaceutique',
      equipment: 'Fournisseur d\'équipements médicaux',
      ngo: 'ONG / Association',
      academic: 'Institution académique',
      government: 'Organisme gouvernemental',
      corporate: 'Entreprise privée',
      other: 'Autre',
    };

    const html = await this.buildEmailHtml(
      'Nouvelle demande de partenariat',
      `
        <p>Une nouvelle demande de partenariat a été soumise et nécessite votre attention.</p>
        
        <div style="background-color: #dbeafe; border-radius: 8px; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; font-weight: bold; color: #1e40af;">Référence: ${data.referenceNumber}</p>
        </div>
        
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold; width: 35%;">Organisation:</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee;">${data.organizationName}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Catégorie:</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee;">${categoryLabels[data.category] || data.category}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Contact:</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee;">${data.contactPerson}</td>
          </tr>
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Email:</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee;"><a href="mailto:${data.email}">${data.email}</a></td>
          </tr>
          <tr>
            <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Téléphone:</td>
            <td style="padding: 10px; border-bottom: 1px solid #eee;">${data.phone}</td>
          </tr>
        </table>
        
        <div style="background-color: #f8fafc; border-radius: 8px; padding: 15px; margin: 20px 0;">
          <p style="margin: 0 0 10px 0; font-weight: bold; color: #475569;">Description:</p>
          <p style="margin: 0; color: #64748b;">${data.description.substring(0, 300)}${data.description.length > 300 ? '...' : ''}</p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${this.frontendUrl}/admin/partners" style="background-color: ${settings.secondaryColor}; color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; font-weight: bold;">
            Examiner la demande
          </a>
        </div>
      `,
    );

    return this.send({
      to: adminEmail,
      subject: `Nouvelle demande de partenariat - ${data.organizationName}`,
      html,
    });
  }

  /**
   * Get base email template with dynamic settings
   */
  private getEmailTemplateWithSettings(options: { title: string; content: string; settings: EmailSettings }): string {
    const { settings } = options;
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${options.title}</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px 0;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, ${settings.primaryColor} 0%, ${settings.secondaryColor} 100%); padding: 30px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 24px;">${settings.clinicName}</h1>
                    <p style="color: rgba(255,255,255,0.9); margin: 5px 0 0 0; font-size: 14px;">${settings.tagline}</p>
                  </td>
                </tr>
                
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <h2 style="color: ${settings.primaryColor}; margin: 0 0 20px 0; font-size: 20px;">${options.title}</h2>
                    <div style="color: #333; line-height: 1.6; font-size: 15px;">
                      ${options.content}
                    </div>
                  </td>
                </tr>
                
                <!-- Footer -->
                <tr>
                  <td style="background-color: #f8f9fa; padding: 20px 30px; text-align: center; border-top: 1px solid #eee;">
                    <p style="margin: 0; color: #666; font-size: 12px;">
                      © ${new Date().getFullYear()} ${settings.clinicName}. Tous droits réservés.
                    </p>
                    <p style="margin: 5px 0 0 0; color: #999; font-size: 11px;">
                      ${settings.address} | ${settings.phone}
                    </p>
                    <p style="margin: 5px 0 0 0; color: #999; font-size: 11px;">
                      <a href="mailto:${settings.email}" style="color: ${settings.secondaryColor}; text-decoration: none;">${settings.email}</a>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }

  /**
   * Build email HTML with dynamic settings
   */
  private async buildEmailHtml(title: string, content: string): Promise<string> {
    const settings = await this.getEmailSettings();
    return this.getEmailTemplateWithSettings({ title, content, settings });
  }

  // ==================== Contact Message Emails ====================

  /**
   * Send reply to contact message
   */
  async sendContactMessageReply(
    email: string,
    data: {
      name: string;
      originalSubject: string;
      originalMessage: string;
      reply: string;
    },
  ): Promise<boolean> {
    const settings = await this.getEmailSettings();
    
    const html = await this.buildEmailHtml(
      `Re: ${data.originalSubject}`,
      `
        <p>Bonjour ${data.name},</p>
        <p>Nous vous remercions pour votre message. Voici notre réponse:</p>
        
        <div style="background-color: #f0fdf4; border-left: 4px solid ${settings.secondaryColor}; padding: 20px; margin: 20px 0; border-radius: 0 8px 8px 0;">
          <p style="margin: 0; white-space: pre-wrap; color: #333;">${data.reply}</p>
        </div>
        
        <div style="background-color: #f8fafc; border-radius: 8px; padding: 15px; margin: 20px 0;">
          <p style="margin: 0 0 10px 0; font-weight: bold; color: #64748b; font-size: 12px;">VOTRE MESSAGE ORIGINAL:</p>
          <p style="margin: 0; color: #94a3b8; font-style: italic; white-space: pre-wrap;">${data.originalMessage.substring(0, 500)}${data.originalMessage.length > 500 ? '...' : ''}</p>
        </div>
        
        <p>N'hésitez pas à nous recontacter si vous avez d'autres questions.</p>
        <p>Cordialement,</p>
        <p><strong>L'équipe de la ${settings.clinicName}</strong></p>
      `,
    );

    return this.send({
      to: email,
      subject: `Re: ${data.originalSubject}`,
      html,
    });
  }

  // ==================== Newsletter Emails ====================

  /**
   * Send welcome email to new newsletter subscriber
   */
  async sendNewsletterWelcome(
    email: string,
    data: {
      name?: string;
      unsubscribeToken: string;
    },
  ): Promise<boolean> {
    const settings = await this.getEmailSettings();
    const unsubscribeUrl = `${this.frontendUrl}/unsubscribe?token=${data.unsubscribeToken}`;

    const html = await this.buildNewsletterEmail({
      subject: `Bienvenue dans notre newsletter!`,
      previewText: `Merci de vous être inscrit à la newsletter de ${settings.clinicName}`,
      content: `
        <p>Bonjour${data.name ? ` ${data.name}` : ''},</p>
        
        <p>Nous sommes ravis de vous compter parmi nos abonnés! 🎉</p>
        
        <p>En vous inscrivant à notre newsletter, vous recevrez:</p>
        
        <ul style="padding-left: 20px; margin: 20px 0;">
          <li style="margin-bottom: 10px;"><strong>Conseils santé</strong> - Des recommandations pratiques pour votre bien-être</li>
          <li style="margin-bottom: 10px;"><strong>Actualités</strong> - Les dernières nouvelles de notre polyclinique</li>
          <li style="margin-bottom: 10px;"><strong>Événements</strong> - Informations sur nos journées de santé et campagnes</li>
          <li style="margin-bottom: 10px;"><strong>Offres exclusives</strong> - Des promotions réservées à nos abonnés</li>
        </ul>
        
        <p>Nous nous engageons à vous envoyer uniquement du contenu pertinent et utile pour votre santé.</p>
        
        <p>À très bientôt!</p>
        <p><strong>L'équipe de la ${settings.clinicName}</strong></p>
      `,
      unsubscribeUrl,
      settings,
    });

    return this.send({
      to: email,
      subject: `Bienvenue dans la newsletter de ${settings.clinicName}!`,
      html,
    });
  }

  /**
   * Send newsletter campaign
   */
  async sendNewsletterCampaign(
    email: string,
    data: {
      subject: string;
      previewText?: string;
      content: string;
      subscriberName?: string;
      unsubscribeToken: string;
    },
  ): Promise<boolean> {
    const settings = await this.getEmailSettings();
    const unsubscribeUrl = `${this.frontendUrl}/unsubscribe?token=${data.unsubscribeToken}`;

    // Personalize content
    let personalizedContent = data.content;
    if (data.subscriberName) {
      personalizedContent = personalizedContent.replace(/\{\{name\}\}/g, data.subscriberName);
    }
    personalizedContent = personalizedContent.replace(/\{\{name\}\}/g, 'cher(e) abonné(e)');

    const html = await this.buildNewsletterEmail({
      subject: data.subject,
      previewText: data.previewText,
      content: personalizedContent,
      unsubscribeUrl,
      settings,
    });

    return this.send({
      to: email,
      subject: data.subject,
      html,
    });
  }

  /**
   * Build newsletter email template
   */
  private async buildNewsletterEmail(options: {
    subject: string;
    previewText?: string;
    content: string;
    unsubscribeUrl: string;
    settings: EmailSettings;
  }): Promise<string> {
    const { settings, unsubscribeUrl } = options;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${options.subject}</title>
        ${options.previewText ? `<meta name="description" content="${options.previewText}">` : ''}
        <!--[if !mso]><!-->
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        </style>
        <!--<![endif]-->
      </head>
      <body style="margin: 0; padding: 0; font-family: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;">
        ${options.previewText ? `<div style="display: none; max-height: 0; overflow: hidden;">${options.previewText}</div>` : ''}
        
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                
                <!-- Header -->
                <tr>
                  <td style="background: linear-gradient(135deg, ${settings.primaryColor} 0%, ${settings.secondaryColor} 100%); padding: 40px 30px; text-align: center;">
                    <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700;">${settings.clinicName}</h1>
                    <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0 0; font-size: 14px; font-weight: 500;">${settings.tagline}</p>
                  </td>
                </tr>
                
                <!-- Content -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <div style="color: #333; line-height: 1.7; font-size: 15px;">
                      ${options.content}
                    </div>
                  </td>
                </tr>
                
                <!-- Divider -->
                <tr>
                  <td style="padding: 0 30px;">
                    <hr style="border: none; border-top: 1px solid #eee; margin: 0;">
                  </td>
                </tr>
                
                <!-- Contact Info -->
                <tr>
                  <td style="padding: 30px; text-align: center;">
                    <p style="margin: 0 0 15px 0; color: #666; font-size: 14px; font-weight: 600;">Besoin de nous contacter?</p>
                    <table cellpadding="0" cellspacing="0" style="margin: 0 auto;">
                      <tr>
                        <td style="padding: 0 15px;">
                          <a href="tel:${settings.phone}" style="color: ${settings.secondaryColor}; text-decoration: none; font-size: 13px;">
                            📞 ${settings.phone}
                          </a>
                        </td>
                        <td style="padding: 0 15px;">
                          <a href="mailto:${settings.email}" style="color: ${settings.secondaryColor}; text-decoration: none; font-size: 13px;">
                            ✉️ ${settings.email}
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                
                <!-- Footer -->
                <tr>
                  <td style="background-color: #f8f9fa; padding: 25px 30px; text-align: center; border-top: 1px solid #eee;">
                    <p style="margin: 0 0 10px 0; color: #666; font-size: 12px;">
                      © ${new Date().getFullYear()} ${settings.clinicName}. Tous droits réservés.
                    </p>
                    <p style="margin: 0 0 15px 0; color: #999; font-size: 11px;">
                      ${settings.address}
                    </p>
                    <p style="margin: 0; font-size: 11px;">
                      <a href="${unsubscribeUrl}" style="color: #999; text-decoration: underline;">
                        Se désabonner de cette newsletter
                      </a>
                    </p>
                  </td>
                </tr>
                
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
  }
}
