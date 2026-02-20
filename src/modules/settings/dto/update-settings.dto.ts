import { IsOptional, IsString, IsNumber, IsBoolean, IsArray, ValidateNested, IsObject } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * General Settings DTO
 */
class GeneralSettingsDto {
  @ApiPropertyOptional({ description: 'Clinic name (English)' })
  @IsOptional()
  @IsString()
  clinicName?: string;

  @ApiPropertyOptional({ description: 'Clinic name (French)' })
  @IsOptional()
  @IsString()
  clinicNameFr?: string;

  @ApiPropertyOptional({ description: 'Tagline (English)' })
  @IsOptional()
  @IsString()
  tagline?: string;

  @ApiPropertyOptional({ description: 'Tagline (French)' })
  @IsOptional()
  @IsString()
  taglineFr?: string;

  @ApiPropertyOptional({ description: 'Logo URL' })
  @IsOptional()
  @IsString()
  logo?: string;

  @ApiPropertyOptional({ description: 'Favicon URL' })
  @IsOptional()
  @IsString()
  favicon?: string;

  @ApiPropertyOptional({ description: 'Primary color (hex)' })
  @IsOptional()
  @IsString()
  primaryColor?: string;

  @ApiPropertyOptional({ description: 'Secondary color (hex)' })
  @IsOptional()
  @IsString()
  secondaryColor?: string;
}

/**
 * Coordinates DTO
 */
class CoordinatesDto {
  @ApiPropertyOptional({ description: 'Latitude' })
  @IsOptional()
  @IsNumber()
  lat?: number;

  @ApiPropertyOptional({ description: 'Longitude' })
  @IsOptional()
  @IsNumber()
  lng?: number;
}

/**
 * Contact Settings DTO
 */
class ContactSettingsDto {
  @ApiPropertyOptional({ description: 'Address (English)' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'Address (French)' })
  @IsOptional()
  @IsString()
  addressFr?: string;

  @ApiPropertyOptional({ description: 'Main phone number' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ description: 'Emergency phone number' })
  @IsOptional()
  @IsString()
  emergencyPhone?: string;

  @ApiPropertyOptional({ description: 'Email address' })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ description: 'Google Maps URL' })
  @IsOptional()
  @IsString()
  mapUrl?: string;

  @ApiPropertyOptional({ description: 'GPS coordinates', type: CoordinatesDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => CoordinatesDto)
  coordinates?: CoordinatesDto;
}

/**
 * Working Hours Settings DTO
 */
class WorkingHoursSettingsDto {
  @ApiPropertyOptional({ description: 'Weekday hours (e.g., "8h00 - 20h00")' })
  @IsOptional()
  @IsString()
  weekdays?: string;

  @ApiPropertyOptional({ description: 'Saturday hours' })
  @IsOptional()
  @IsString()
  saturday?: string;

  @ApiPropertyOptional({ description: 'Sunday hours' })
  @IsOptional()
  @IsString()
  sunday?: string;

  @ApiPropertyOptional({ description: 'Emergency hours (e.g., "24h/24")' })
  @IsOptional()
  @IsString()
  emergencyHours?: string;
}

/**
 * Social Media Settings DTO
 */
class SocialSettingsDto {
  @ApiPropertyOptional({ description: 'Facebook URL' })
  @IsOptional()
  @IsString()
  facebook?: string;

  @ApiPropertyOptional({ description: 'Twitter/X URL' })
  @IsOptional()
  @IsString()
  twitter?: string;

  @ApiPropertyOptional({ description: 'Instagram URL' })
  @IsOptional()
  @IsString()
  instagram?: string;

  @ApiPropertyOptional({ description: 'LinkedIn URL' })
  @IsOptional()
  @IsString()
  linkedin?: string;

  @ApiPropertyOptional({ description: 'YouTube URL' })
  @IsOptional()
  @IsString()
  youtube?: string;

  @ApiPropertyOptional({ description: 'WhatsApp number or URL' })
  @IsOptional()
  @IsString()
  whatsapp?: string;
}

/**
 * SEO Settings DTO
 */
class SeoSettingsDto {
  @ApiPropertyOptional({ description: 'Meta title' })
  @IsOptional()
  @IsString()
  metaTitle?: string;

  @ApiPropertyOptional({ description: 'Meta description' })
  @IsOptional()
  @IsString()
  metaDescription?: string;

  @ApiPropertyOptional({ description: 'Meta keywords', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  metaKeywords?: string[];

  @ApiPropertyOptional({ description: 'Open Graph image URL' })
  @IsOptional()
  @IsString()
  ogImage?: string;
}

/**
 * About Settings DTO
 */
class AboutSettingsDto {
  @ApiPropertyOptional({ description: 'Description (English)' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Description (French)' })
  @IsOptional()
  @IsString()
  descriptionFr?: string;

  @ApiPropertyOptional({ description: 'Mission statement (English)' })
  @IsOptional()
  @IsString()
  mission?: string;

  @ApiPropertyOptional({ description: 'Mission statement (French)' })
  @IsOptional()
  @IsString()
  missionFr?: string;

  @ApiPropertyOptional({ description: 'Vision statement (English)' })
  @IsOptional()
  @IsString()
  vision?: string;

  @ApiPropertyOptional({ description: 'Vision statement (French)' })
  @IsOptional()
  @IsString()
  visionFr?: string;

  @ApiPropertyOptional({ description: 'Promise statement (English)' })
  @IsOptional()
  @IsString()
  promise?: string;

  @ApiPropertyOptional({ description: 'Promise statement (French)' })
  @IsOptional()
  @IsString()
  promiseFr?: string;

  @ApiPropertyOptional({ description: 'Highlight box title (English)' })
  @IsOptional()
  @IsString()
  highlightTitle?: string;

  @ApiPropertyOptional({ description: 'Highlight box title (French)' })
  @IsOptional()
  @IsString()
  highlightTitleFr?: string;

  @ApiPropertyOptional({ description: 'Highlight box text (English)' })
  @IsOptional()
  @IsString()
  highlightText?: string;

  @ApiPropertyOptional({ description: 'Highlight box text (French)' })
  @IsOptional()
  @IsString()
  highlightTextFr?: string;

  @ApiPropertyOptional({ description: 'Feature bullet points (English)', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];

  @ApiPropertyOptional({ description: 'Feature bullet points (French)', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  featuresFr?: string[];
}

/**
 * Section Images DTO
 * Named image slots for front-office page sections
 */
class SectionImagesDto {
  @ApiPropertyOptional({ description: 'Hero section main image URL' })
  @IsOptional()
  @IsString()
  heroMain?: string;

  @ApiPropertyOptional({ description: 'About section — facility image' })
  @IsOptional()
  @IsString()
  aboutFacility?: string;

  @ApiPropertyOptional({ description: 'About section — consultation image' })
  @IsOptional()
  @IsString()
  aboutConsultation?: string;

  @ApiPropertyOptional({ description: 'About section — surgery image' })
  @IsOptional()
  @IsString()
  aboutSurgery?: string;

  @ApiPropertyOptional({ description: 'CTA section banner image' })
  @IsOptional()
  @IsString()
  ctaBanner?: string;

  @ApiPropertyOptional({ description: 'About page — facility image' })
  @IsOptional()
  @IsString()
  aboutPageFacility?: string;

  @ApiPropertyOptional({ description: 'About page — staff image' })
  @IsOptional()
  @IsString()
  aboutPageStaff?: string;

  @ApiPropertyOptional({ description: 'About page — consultation image' })
  @IsOptional()
  @IsString()
  aboutPageConsultation?: string;
}

/**
 * Feature Settings DTO
 */
class FeatureSettingsDto {
  @ApiPropertyOptional({ description: 'Enable appointments feature' })
  @IsOptional()
  @IsBoolean()
  appointmentsEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Enable chat feature' })
  @IsOptional()
  @IsBoolean()
  chatEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Enable newsletter feature' })
  @IsOptional()
  @IsBoolean()
  newsletterEnabled?: boolean;

  @ApiPropertyOptional({ description: 'Enable testimonial submission' })
  @IsOptional()
  @IsBoolean()
  testimonialSubmissionEnabled?: boolean;
}

/**
 * Update Settings DTO
 * All fields are optional - only send what you want to update
 */
export class UpdateSettingsDto {
  @ApiPropertyOptional({ description: 'General settings', type: GeneralSettingsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => GeneralSettingsDto)
  general?: GeneralSettingsDto;

  @ApiPropertyOptional({ description: 'Contact settings', type: ContactSettingsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ContactSettingsDto)
  contact?: ContactSettingsDto;

  @ApiPropertyOptional({ description: 'Working hours settings', type: WorkingHoursSettingsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => WorkingHoursSettingsDto)
  workingHours?: WorkingHoursSettingsDto;

  @ApiPropertyOptional({ description: 'Social media settings', type: SocialSettingsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SocialSettingsDto)
  social?: SocialSettingsDto;

  @ApiPropertyOptional({ description: 'SEO settings', type: SeoSettingsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SeoSettingsDto)
  seo?: SeoSettingsDto;

  @ApiPropertyOptional({ description: 'Feature toggles', type: FeatureSettingsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => FeatureSettingsDto)
  features?: FeatureSettingsDto;

  @ApiPropertyOptional({ description: 'About page content', type: AboutSettingsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => AboutSettingsDto)
  about?: AboutSettingsDto;

  @ApiPropertyOptional({ description: 'Section images for front-office pages', type: SectionImagesDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SectionImagesDto)
  sectionImages?: SectionImagesDto;
}
