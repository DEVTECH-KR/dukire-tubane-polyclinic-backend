import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Settings } from './entities/settings.entity';
import { UpdateSettingsDto } from './dto';
import { RedisService } from '@shared/redis/redis.service';
import { Department } from '@modules/departments/entities/department.entity';
import { Doctor } from '@modules/doctors/entities/doctor.entity';
import { Service } from '@modules/services/entities/service.entity';

const SETTINGS_CACHE_KEY = 'platform:settings';
const STATS_CACHE_KEY = 'platform:public_stats';
const SETTINGS_CACHE_TTL = 3600; // 1 hour
const STATS_CACHE_TTL = 300; // 5 minutes

@Injectable()
export class SettingsService {
  private defaultSettings: Partial<Settings> = {
    general: {
      clinicName: 'Polyclinique Dukire Tubane',
      clinicNameFr: 'Polyclinique Dukire Tubane',
      tagline: 'Your health, our priority',
      taglineFr: 'Votre santé, notre priorité',
      logo: '/images/logo.png',
      favicon: '/favicon.ico',
      primaryColor: '#0d5c63',
      secondaryColor: '#00a99d',
    },
    contact: {
      address: 'Avenue de la Révolution, Bujumbura, Burundi',
      addressFr: 'Avenue de la Révolution, Bujumbura, Burundi',
      phone: '+257 22 XX XX XX',
      emergencyPhone: '+257 22 XX XX XX',
      email: 'contact@dukiretubane.bi',
      mapUrl: '',
      coordinates: { lat: -3.3761, lng: 29.3599 },
    },
    workingHours: {
      weekdays: '8h00 - 20h00',
      saturday: '8h00 - 16h00',
      sunday: 'Urgences uniquement',
      emergencyHours: '24h/24',
    },
    social: {
      facebook: '',
      twitter: '',
      instagram: '',
      linkedin: '',
      youtube: '',
      whatsapp: '',
    },
    features: {
      appointmentsEnabled: true,
      chatEnabled: false,
      newsletterEnabled: true,
      testimonialSubmissionEnabled: false,
    },
    about: {
      description: 'Polyclinique Dukire Tubane is a leading healthcare facility located in Carama, Gahahe, Burundi. We are committed to providing quality medical care through innovation, compassion, and unwavering dedication to the well-being of our patients.',
      descriptionFr: 'La Polyclinique Dukire Tubane est un établissement de santé de référence situé à Carama, Gahahe au Burundi. Nous nous engageons à fournir des soins médicaux de qualité à travers l\'innovation, la compassion et un dévouement sans faille au bien-être de nos patients.',
      mission: 'To provide comprehensive, patient-centered healthcare combining medical excellence and genuine compassion.',
      missionFr: 'Fournir des soins de santé complets et centrés sur le patient, combinant excellence médicale et compassion genuine.',
      vision: 'To be the leading healthcare provider in our region, recognized for innovative treatments and exceptional outcomes.',
      visionFr: 'Être le prestataire de soins de santé de référence dans notre région, reconnu pour nos traitements innovants et nos résultats exceptionnels.',
      promise: 'Every patient will receive the highest quality care in a comfortable and caring environment.',
      promiseFr: 'Chaque patient recevra des soins de la plus haute qualité dans un environnement confortable et bienveillant.',
      highlightTitle: 'Patient-Centered Approach',
      highlightTitleFr: 'Approche Centrée sur le Patient',
      highlightText: 'Every treatment plan is carefully personalized to meet the individual needs of patients and their medical history.',
      highlightTextFr: 'Chaque plan de traitement est soigneusement personnalisé pour répondre aux besoins individuels des patients et à leur historique médical.',
      features: [
        'Advanced diagnostic technology',
        'Qualified and dedicated medical staff',
        'Comprehensive care programs',
        'Emergency services available',
      ],
      featuresFr: [
        'Technologie de diagnostic avancée',
        'Personnel médical qualifié et dévoué',
        'Programmes de soins complets',
        'Services d\'urgence disponibles',
      ],
    },
    sectionImages: {
      heroMain: '/assets/img/health/staff-8.webp',
      aboutFacility: '/assets/img/health/facilities-6.webp',
      aboutConsultation: '/assets/img/health/consultation-3.webp',
      aboutSurgery: '/assets/img/health/surgery-2.webp',
      ctaBanner: '/assets/img/health/showcase-2.webp',
      aboutPageFacility: '/assets/img/health/facilities-3.webp',
      aboutPageStaff: '/assets/img/health/staff-12.webp',
      aboutPageConsultation: '/assets/img/health/consultation-4.webp',
    },
  };

  constructor(
    @InjectRepository(Settings)
    private readonly repository: Repository<Settings>,
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
    @InjectRepository(Doctor)
    private readonly doctorRepository: Repository<Doctor>,
    @InjectRepository(Service)
    private readonly serviceRepository: Repository<Service>,
    private readonly redisService: RedisService,
  ) {}

  /**
   * Get current settings (with caching)
   */
  async getSettings(): Promise<Settings> {
    // Try cache first
    const cached = await this.redisService.getJson<Settings>(SETTINGS_CACHE_KEY);
    if (cached) {
      return cached;
    }

    // Get from database or create default
    let settings = await this.repository.findOne({ where: { id: 'main' } });

    if (!settings) {
      settings = this.repository.create({
        id: 'main',
        ...this.defaultSettings,
      } as Settings);
      settings = await this.repository.save(settings);
    }

    // Cache the settings
    await this.redisService.setJson(SETTINGS_CACHE_KEY, settings, SETTINGS_CACHE_TTL);

    return settings;
  }

  /**
   * Update settings
   */
  async updateSettings(data: UpdateSettingsDto): Promise<Settings> {
    let settings = await this.repository.findOne({ where: { id: 'main' } });

    if (!settings) {
      settings = this.repository.create({
        id: 'main',
        ...this.defaultSettings,
      } as Settings);
    }

    // Deep merge the settings - handle nested objects carefully
    if (data.general) {
      settings.general = { ...settings.general, ...data.general };
    }
    if (data.contact) {
      // Handle coordinates separately to preserve existing values
      const { coordinates, ...contactRest } = data.contact;
      settings.contact = { ...settings.contact, ...contactRest };
      if (coordinates) {
        settings.contact.coordinates = {
          lat: coordinates.lat ?? settings.contact.coordinates?.lat ?? 0,
          lng: coordinates.lng ?? settings.contact.coordinates?.lng ?? 0,
        };
      }
    }
    if (data.workingHours) {
      settings.workingHours = { ...settings.workingHours, ...data.workingHours };
    }
    if (data.social) {
      settings.social = { ...settings.social, ...data.social };
    }
    if (data.seo) {
      settings.seo = { ...settings.seo, ...data.seo };
    }
    if (data.features) {
      settings.features = { ...settings.features, ...data.features };
    }
    if (data.about) {
      settings.about = { ...settings.about, ...data.about };
    }
    if (data.sectionImages) {
      settings.sectionImages = { ...settings.sectionImages, ...data.sectionImages };
    }

    settings.updatedAt = new Date();
    const saved = await this.repository.save(settings);

    // Invalidate cache
    await this.redisService.del(SETTINGS_CACHE_KEY);

    return saved;
  }

  /**
   * Get public settings (subset for frontend)
   */
  async getPublicSettings() {
    const settings = await this.getSettings();

    return {
      clinicName: settings.general.clinicName,
      clinicNameFr: settings.general.clinicNameFr,
      tagline: settings.general.tagline,
      taglineFr: settings.general.taglineFr,
      logo: settings.general.logo,
      favicon: settings.general.favicon,
      primaryColor: settings.general.primaryColor,
      secondaryColor: settings.general.secondaryColor,
      contact: settings.contact,
      workingHours: settings.workingHours,
      social: settings.social,
      features: settings.features,
      about: settings.about ?? null,
      sectionImages: settings.sectionImages ?? null,
    };
  }

  /**
   * Get aggregated public stats for the front-office
   * Cached for 5 minutes to avoid excessive DB queries
   */
  async getPublicStats() {
    // Try cache first
    const cached = await this.redisService.getJson<Record<string, number>>(STATS_CACHE_KEY);
    if (cached) {
      return cached;
    }

    const [departmentCount, doctorCount, serviceCount] = await Promise.all([
      this.departmentRepository.count({ where: { isActive: true } }),
      this.doctorRepository.count({ where: { isActive: true } }),
      this.serviceRepository.count({ where: { isActive: true } }),
    ]);

    const stats = {
      departments: departmentCount,
      doctors: doctorCount,
      services: serviceCount,
      // These are curated values managed by the clinic — not auto-computed
      patients: 15000,
      satisfaction: 98,
      yearsOfExperience: 10,
    };

    // Cache the stats
    await this.redisService.setJson(STATS_CACHE_KEY, stats, STATS_CACHE_TTL);

    return stats;
  }
}
