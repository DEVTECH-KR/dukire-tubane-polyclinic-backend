import { IsOptional, IsString, IsEnum, IsBoolean, IsNotEmpty, IsEmail, IsUrl, IsDateString, IsIn } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PartnerCategory, PartnershipTier, PartnershipApplicationStatus } from '@shared/enums';
import { PaginationDto } from '@shared/dto/pagination.dto';

/**
 * DTO for filtering partners in admin panel
 */
export class AdminPartnerFilterDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Search term for name or description' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: PartnerCategory, description: 'Filter by category' })
  @IsOptional()
  @IsEnum(PartnerCategory)
  category?: PartnerCategory;

  @ApiPropertyOptional({ enum: PartnershipTier, description: 'Filter by tier' })
  @IsOptional()
  @IsEnum(PartnershipTier)
  tier?: PartnershipTier;

  @ApiPropertyOptional({ description: 'Filter by active status' })
  @IsOptional()
  @IsString()
  isActive?: string;

  @ApiPropertyOptional({ description: 'Filter by featured status' })
  @IsOptional()
  @IsString()
  featured?: string;
}

/**
 * DTO for filtering partnership applications in admin panel
 */
export class AdminPartnershipRequestFilterDto extends PaginationDto {
  @ApiPropertyOptional({ enum: PartnershipApplicationStatus, description: 'Filter by status' })
  @IsOptional()
  @IsEnum(PartnershipApplicationStatus)
  status?: PartnershipApplicationStatus;
}

/**
 * DTO for creating a partner
 */
export class CreatePartnerDto {
  @ApiPropertyOptional()
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  logo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  website?: string;

  @ApiPropertyOptional({ enum: PartnerCategory })
  @IsOptional()
  @IsEnum(PartnerCategory)
  category?: PartnerCategory;

  @ApiPropertyOptional({ enum: PartnershipTier })
  @IsOptional()
  @IsEnum(PartnershipTier)
  tier?: PartnershipTier;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descriptionFr?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descriptionEn?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  partnerSince?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Boolean)
  featured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Boolean)
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  contactName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  contactEmail?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  contactPhone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  benefits?: string[];
}

/**
 * DTO for updating application status
 */
export class UpdateApplicationStatusDto {
  @ApiPropertyOptional({ enum: PartnershipApplicationStatus })
  @IsEnum(PartnershipApplicationStatus)
  status: PartnershipApplicationStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ description: 'Predefined rejection reason code' })
  @IsOptional()
  @IsString()
  @IsIn(['scope_mismatch', 'incomplete_information', 'capacity_constraints', 'geographic_limitations', 'other'])
  rejectionReason?: string;

  @ApiPropertyOptional({ description: 'Detailed feedback for applicant' })
  @IsOptional()
  @IsString()
  rejectionFeedback?: string;
}

/**
 * DTO for activating an approved partnership application into a Partner
 */
export class ActivatePartnerDto {
  @ApiPropertyOptional({ description: 'Partner logo URL' })
  @IsOptional()
  @IsString()
  logo?: string;

  @ApiPropertyOptional({ enum: PartnershipTier, description: 'Partnership tier level' })
  @IsOptional()
  @IsEnum(PartnershipTier)
  tier?: PartnershipTier;

  @ApiPropertyOptional({ description: 'Description in English' })
  @IsOptional()
  @IsString()
  descriptionEn?: string;

  @ApiPropertyOptional({ description: 'Partner since date (defaults to today)' })
  @IsOptional()
  @IsDateString()
  partnerSince?: string;

  @ApiPropertyOptional({ description: 'Partnership benefits' })
  @IsOptional()
  benefits?: string[];

  @ApiPropertyOptional({ description: 'Featured partner flag' })
  @IsOptional()
  @Type(() => Boolean)
  featured?: boolean;
}

/**
 * DTO for submitting a partnership application (public)
 */
export class SubmitPartnershipApplicationDto {
  // Organization Information
  @ApiProperty({ description: 'Organization name' })
  @IsString()
  @IsNotEmpty()
  organizationName: string;

  @ApiProperty({ enum: PartnerCategory, description: 'Organization category' })
  @IsEnum(PartnerCategory)
  category: PartnerCategory;

  @ApiPropertyOptional({ description: 'Organization website' })
  @IsOptional()
  @IsUrl()
  website?: string;

  @ApiPropertyOptional({ description: 'Organization address' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'Country', default: 'Burundi' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ description: 'Organization size', example: '11-50' })
  @IsOptional()
  @IsString()
  @IsIn(['1-10', '11-50', '51-200', '200+'])
  organizationSize?: string;

  // Contact Person Information
  @ApiProperty({ description: 'Contact person full name' })
  @IsString()
  @IsNotEmpty()
  contactPerson: string;

  @ApiPropertyOptional({ description: 'Contact person position/title' })
  @IsOptional()
  @IsString()
  position?: string;

  @ApiProperty({ description: 'Contact email address' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'Contact phone number' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiPropertyOptional({ description: 'Preferred contact method', default: 'email' })
  @IsOptional()
  @IsString()
  @IsIn(['email', 'phone', 'both'])
  preferredContactMethod?: string;

  // Partnership Details
  @ApiProperty({ description: 'Organization description' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ description: 'Partnership goals and objectives' })
  @IsString()
  @IsNotEmpty()
  partnershipGoals: string;

  @ApiPropertyOptional({ description: 'Previous collaborations with healthcare institutions' })
  @IsOptional()
  @IsString()
  previousCollaborations?: string;

  @ApiPropertyOptional({ description: 'Expected partnership start date' })
  @IsOptional()
  @IsDateString()
  expectedStartDate?: string;
}
