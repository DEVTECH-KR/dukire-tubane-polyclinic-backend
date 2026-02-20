/**
 * Shared Enums
 * All enums used across the application, aligned with frontend types
 */

// ==================== User & Auth ====================

export enum AdminRole {
  SUPER_ADMIN = 'super_admin',
  ADMIN = 'admin',
  MANAGER = 'manager',
  EDITOR = 'editor',
  VIEWER = 'viewer',
}

export enum Permission {
  // Dashboard
  DASHBOARD_VIEW = 'dashboard.view',
  
  // Users
  USERS_VIEW = 'users.view',
  USERS_CREATE = 'users.create',
  USERS_EDIT = 'users.edit',
  USERS_DELETE = 'users.delete',
  
  // Doctors
  DOCTORS_VIEW = 'doctors.view',
  DOCTORS_CREATE = 'doctors.create',
  DOCTORS_EDIT = 'doctors.edit',
  DOCTORS_DELETE = 'doctors.delete',
  
  // Services
  SERVICES_VIEW = 'services.view',
  SERVICES_CREATE = 'services.create',
  SERVICES_EDIT = 'services.edit',
  SERVICES_DELETE = 'services.delete',
  
  // Appointments
  APPOINTMENTS_VIEW = 'appointments.view',
  APPOINTMENTS_CREATE = 'appointments.create',
  APPOINTMENTS_EDIT = 'appointments.edit',
  APPOINTMENTS_DELETE = 'appointments.delete',
  
  // Messages
  MESSAGES_VIEW = 'messages.view',
  MESSAGES_REPLY = 'messages.reply',
  MESSAGES_DELETE = 'messages.delete',
  
  // News
  NEWS_VIEW = 'news.view',
  NEWS_CREATE = 'news.create',
  NEWS_EDIT = 'news.edit',
  NEWS_DELETE = 'news.delete',
  
  // Partners
  PARTNERS_VIEW = 'partners.view',
  PARTNERS_CREATE = 'partners.create',
  PARTNERS_EDIT = 'partners.edit',
  PARTNERS_DELETE = 'partners.delete',
  
  // Gallery
  GALLERY_VIEW = 'gallery.view',
  GALLERY_CREATE = 'gallery.create',
  GALLERY_EDIT = 'gallery.edit',
  GALLERY_DELETE = 'gallery.delete',
  
  // Testimonials
  TESTIMONIALS_VIEW = 'testimonials.view',
  TESTIMONIALS_CREATE = 'testimonials.create',
  TESTIMONIALS_EDIT = 'testimonials.edit',
  TESTIMONIALS_DELETE = 'testimonials.delete',
  
  // Newsletter
  NEWSLETTER_VIEW = 'newsletter.view',
  NEWSLETTER_SEND = 'newsletter.send',
  NEWSLETTER_MANAGE = 'newsletter.manage',
  
  // FAQ
  FAQ_VIEW = 'faq.view',
  FAQ_CREATE = 'faq.create',
  FAQ_EDIT = 'faq.edit',
  FAQ_DELETE = 'faq.delete',
  
  // Announcements
  ANNOUNCEMENTS_VIEW = 'announcements.view',
  ANNOUNCEMENTS_CREATE = 'announcements.create',
  ANNOUNCEMENTS_EDIT = 'announcements.edit',
  ANNOUNCEMENTS_DELETE = 'announcements.delete',
  
  // Settings
  SETTINGS_VIEW = 'settings.view',
  SETTINGS_EDIT = 'settings.edit',
  
  // System
  SYSTEM_VIEW = 'system.view',
  SYSTEM_MANAGE = 'system.manage',
}

// ==================== Content ====================

export enum ServiceCategory {
  PRIMARY_CARE = 'primary-care',
  SPECIALTY = 'specialty',
  DIAGNOSTICS = 'diagnostics',
  EMERGENCY = 'emergency',
  MATERNAL = 'maternal',
  PREVENTION = 'prevention',
  SUPPORT = 'support',
}

export enum GalleryCategory {
  FACILITIES = 'facilities',
  STAFF = 'staff',
  EQUIPMENT = 'equipment',
  EVENTS = 'events',
  PATIENTS = 'patients',
}

export enum FAQCategory {
  GENERAL = 'general',
  APPOINTMENTS = 'appointments',
  SERVICES = 'services',
  INSURANCE = 'insurance',
  EMERGENCY = 'emergency',
  VISITING = 'visiting',
}

// ==================== News ====================

export enum NewsCategory {
  ANNOUNCEMENT = 'announcement',
  EVENT = 'event',
  HEALTH_TIPS = 'health_tips',
  PARTNERSHIP = 'partnership',
  ACHIEVEMENT = 'achievement',
  SERVICE = 'service',
  COMMUNITY = 'community',
  PRESS = 'press',
}

export enum NewsPriority {
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
}

export enum NewsStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

export enum AnnouncementType {
  INFO = 'info',
  WARNING = 'warning',
  SUCCESS = 'success',
  URGENT = 'urgent',
}

export enum EventStatus {
  UPCOMING = 'upcoming',
  ONGOING = 'ongoing',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

// ==================== Partners ====================

export enum PartnerCategory {
  HEALTHCARE = 'healthcare',
  INSURANCE = 'insurance',
  PHARMACEUTICAL = 'pharmaceutical',
  EQUIPMENT = 'equipment',
  NGO = 'ngo',
  ACADEMIC = 'academic',
  GOVERNMENT = 'government',
  CORPORATE = 'corporate',
  OTHER = 'other',
}

export enum PartnershipTier {
  PLATINUM = 'platinum',
  GOLD = 'gold',
  SILVER = 'silver',
  BRONZE = 'bronze',
}

export enum PartnershipStatus {
  ACTIVE = 'active',
  PENDING = 'pending',
  INACTIVE = 'inactive',
}

export enum PartnershipApplicationStatus {
  PENDING = 'pending',
  UNDER_REVIEW = 'under_review',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

// ==================== Appointments ====================

export enum AppointmentStatus {
  PENDING = 'pending',
  VALIDATED = 'validated',
  REJECTED = 'rejected',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

// ==================== Contact ====================

export enum ContactMessageType {
  GENERAL = 'general',
  QUOTATION = 'quotation',
}

export enum ContactMessageStatus {
  UNREAD = 'unread',
  READ = 'read',
  REPLIED = 'replied',
}

export enum SubscriberStatus {
  ACTIVE = 'active',
  UNSUBSCRIBED = 'unsubscribed',
}

export enum SubscriberSource {
  WEBSITE = 'website',
  MANUAL = 'manual',
  IMPORT = 'import',
}

// ==================== Notifications ====================

export enum NotificationType {
  INFO = 'info',
  SUCCESS = 'success',
  WARNING = 'warning',
  ERROR = 'error',
}

// ==================== Audit ====================

export enum AuditAction {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LOGIN = 'login',
  LOGOUT = 'logout',
  PASSWORD_RESET = 'password_reset',
  TWO_FACTOR_ENABLE = 'two_factor_enable',
  TWO_FACTOR_DISABLE = 'two_factor_disable',
  PUBLISH = 'publish',
  UNPUBLISH = 'unpublish',
  ARCHIVE = 'archive',
  TOGGLE_FEATURED = 'toggle_featured',
  TOGGLE_ACTIVE = 'toggle_active',
}
