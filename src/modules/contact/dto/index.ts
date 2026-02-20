import { IsOptional, IsString, IsEnum, IsArray, IsUUID, IsBoolean, IsNotEmpty, IsEmail, MaxLength, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@shared/dto/pagination.dto';
import { ContactMessageStatus, ContactMessageType, SubscriberStatus } from '@shared/enums';
import { CampaignStatus } from '../entities/newsletter-campaign.entity';
import { Transform, Type } from 'class-transformer';

/**
 * DTO for filtering admin messages
 */
export class AdminMessageFilterDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filter by status', enum: ContactMessageStatus })
  @IsOptional()
  @IsEnum(ContactMessageStatus)
  status?: ContactMessageStatus;

  @ApiPropertyOptional({ description: 'Filter by type (general or quotation)', enum: ContactMessageType })
  @IsOptional()
  @IsEnum(ContactMessageType)
  type?: ContactMessageType;

  @ApiPropertyOptional({ description: 'Search in name, email, subject, message' })
  @IsOptional()
  @IsString()
  search?: string;
}

/**
 * DTO for filtering newsletter subscribers
 */
export class AdminSubscriberFilterDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filter by status', enum: SubscriberStatus })
  @IsOptional()
  @IsEnum(SubscriberStatus)
  status?: SubscriberStatus;

  @ApiPropertyOptional({ description: 'Search in email or name' })
  @IsOptional()
  @IsString()
  search?: string;
}

/**
 * DTO for submitting a contact message
 * All required fields are properly validated
 */
export class SubmitContactMessageDto {
  @ApiProperty({ description: 'Sender name' })
  @IsString()
  @IsNotEmpty({ message: 'Le nom est requis' })
  @MinLength(2, { message: 'Le nom doit contenir au moins 2 caractères' })
  @MaxLength(100, { message: 'Le nom ne peut pas dépasser 100 caractères' })
  name: string;

  @ApiProperty({ description: 'Sender email' })
  @IsEmail({}, { message: 'Veuillez fournir une adresse email valide' })
  @IsNotEmpty({ message: 'L\'email est requis' })
  @MaxLength(255, { message: 'L\'email ne peut pas dépasser 255 caractères' })
  email: string;

  @ApiPropertyOptional({ description: 'Sender phone' })
  @IsOptional()
  @IsString()
  @MaxLength(20, { message: 'Le numéro de téléphone ne peut pas dépasser 20 caractères' })
  phone?: string;

  @ApiProperty({ description: 'Message subject' })
  @IsString()
  @IsNotEmpty({ message: 'Le sujet est requis' })
  @MinLength(3, { message: 'Le sujet doit contenir au moins 3 caractères' })
  @MaxLength(200, { message: 'Le sujet ne peut pas dépasser 200 caractères' })
  subject: string;

  @ApiProperty({ description: 'Message content' })
  @IsString()
  @IsNotEmpty({ message: 'Le message est requis' })
  @MinLength(10, { message: 'Le message doit contenir au moins 10 caractères' })
  @MaxLength(5000, { message: 'Le message ne peut pas dépasser 5000 caractères' })
  message: string;

  @ApiPropertyOptional({ description: 'Message type (general or quotation)', enum: ContactMessageType })
  @IsOptional()
  @IsEnum(ContactMessageType)
  type?: ContactMessageType;
}

/**
 * DTO for filtering campaigns
 */
export class AdminCampaignFilterDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filter by status', enum: CampaignStatus })
  @IsOptional()
  @IsEnum(CampaignStatus)
  status?: CampaignStatus;
}

/**
 * DTO for sending a campaign
 */
export class SendCampaignDto {
  @ApiPropertyOptional({ description: 'Send to all active subscribers' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  sendToAll?: boolean;

  @ApiPropertyOptional({ description: 'Specific subscriber IDs to send to' })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  @Type(() => String)
  subscriberIds?: string[];
}

/**
 * DTO for newsletter subscription
 */
export class NewsletterSubscribeDto {
  @ApiProperty({ description: 'Subscriber email' })
  @IsEmail({}, { message: 'Veuillez fournir une adresse email valide' })
  @IsNotEmpty({ message: 'L\'email est requis' })
  @MaxLength(255, { message: 'L\'email ne peut pas dépasser 255 caractères' })
  email: string;

  @ApiPropertyOptional({ description: 'Subscriber name' })
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Le nom ne peut pas dépasser 100 caractères' })
  name?: string;
}

/**
 * DTO for newsletter unsubscription
 */
export class NewsletterUnsubscribeDto {
  @ApiProperty({ description: 'Subscriber email' })
  @IsEmail({}, { message: 'Veuillez fournir une adresse email valide' })
  @IsNotEmpty({ message: 'L\'email est requis' })
  email: string;
}

/**
 * DTO for replying to a message
 */
export class ReplyMessageDto {
  @ApiProperty({ description: 'Reply content' })
  @IsString()
  @IsNotEmpty({ message: 'La réponse est requise' })
  @MinLength(10, { message: 'La réponse doit contenir au moins 10 caractères' })
  @MaxLength(10000, { message: 'La réponse ne peut pas dépasser 10000 caractères' })
  reply: string;
}

/**
 * DTO for bulk deleting messages
 */
export class BulkDeleteMessagesDto {
  @ApiProperty({ description: 'Array of message IDs to delete' })
  @IsArray()
  @IsUUID('4', { each: true })
  ids: string[];
}

/**
 * DTO for sending test email
 */
export class SendTestEmailDto {
  @ApiProperty({ description: 'Test email recipient' })
  @IsEmail({}, { message: 'Veuillez fournir une adresse email valide' })
  @IsNotEmpty({ message: 'L\'email est requis' })
  email: string;
}
