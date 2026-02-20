import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

// Configuration
import appConfig from '@config/app.config';
import databaseConfig from '@config/database.config';
import jwtConfig from '@config/jwt.config';
import redisConfig from '@config/redis.config';
import mailConfig from '@config/mail.config';
import cloudinaryConfig from '@config/cloudinary.config';

// Database
import { getDatabaseConfig } from '@database/database.config';

// Core Modules
import { AuthModule } from '@modules/auth/auth.module';
import { UsersModule } from '@modules/users/users.module';

// Content Modules
import { DepartmentsModule } from '@modules/departments/departments.module';
import { ServicesModule } from '@modules/services/services.module';
import { DoctorsModule } from '@modules/doctors/doctors.module';
import { TestimonialsModule } from '@modules/testimonials/testimonials.module';
import { GalleryModule } from '@modules/gallery/gallery.module';
import { FaqModule } from '@modules/faq/faq.module';

// Lead Generation Modules
import { AppointmentsModule } from '@modules/appointments/appointments.module';
import { ContactModule } from '@modules/contact/contact.module';
import { PartnersModule } from '@modules/partners/partners.module';
import { NewsModule } from '@modules/news/news.module';

// System Modules
import { SettingsModule } from '@modules/settings/settings.module';
import { NotificationsModule } from '@modules/notifications/notifications.module';
import { AuditModule } from '@modules/audit/audit.module';
import { DashboardModule } from '@modules/dashboard/dashboard.module';

// Shared
import { RedisModule } from '@shared/redis/redis.module';
import { MailModule } from '@shared/mail/mail.module';
import { HealthModule } from '@shared/health/health.module';
import { UploadModule } from '@shared/upload/upload.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, jwtConfig, redisConfig, mailConfig, cloudinaryConfig],
      envFilePath: ['.env.local', '.env'],
    }),

    // Database
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: getDatabaseConfig,
    }),

    // Rate Limiting
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: config.get<number>('RATE_LIMIT_TTL', 60000),
          limit: config.get<number>('RATE_LIMIT_MAX', 100),
        },
      ],
    }),

    // Shared Modules
    RedisModule,
    MailModule,
    HealthModule,
    UploadModule,

    // Core Modules
    AuthModule,
    UsersModule,

    // Content Modules
    DepartmentsModule,
    ServicesModule,
    DoctorsModule,
    TestimonialsModule,
    GalleryModule,
    FaqModule,

    // Lead Generation Modules
    AppointmentsModule,
    ContactModule,
    PartnersModule,
    NewsModule,

    // System Modules
    SettingsModule,
    NotificationsModule,
    AuditModule,
    DashboardModule,
  ],
  providers: [
    // Global Rate Limiting Guard
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
