import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsEnum,
  IsArray,
  IsObject,
  IsBoolean,
  IsNumber,
} from 'class-validator';
import { Transform } from 'class-transformer';
import {
  UploadFolder,
  CloudinaryResourceType,
  CloudinaryTransformation,
} from '../interfaces';

/**
 * DTO for upload request options
 */
export class UploadOptionsDto {
  @ApiPropertyOptional({
    enum: UploadFolder,
    description: 'Folder to upload to',
  })
  @IsOptional()
  @IsString()
  folder?: string;

  @ApiPropertyOptional({
    enum: ['image', 'video', 'raw', 'auto'],
    description: 'Resource type',
  })
  @IsOptional()
  @IsString()
  resourceType?: CloudinaryResourceType;

  @ApiPropertyOptional({ description: 'Custom public ID' })
  @IsOptional()
  @IsString()
  publicId?: string;

  @ApiPropertyOptional({ description: 'Tags for the resource', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.split(',').map((t) => t.trim());
    }
    return value;
  })
  tags?: string[];

  @ApiPropertyOptional({
    description: 'Whether to overwrite existing file',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  overwrite?: boolean;
}

/**
 * Response DTO for single file upload
 */
export class UploadResponseDto {
  @ApiProperty({ description: 'Cloudinary public ID' })
  publicId: string;

  @ApiProperty({ description: 'Secure URL to access the file' })
  url: string;

  @ApiProperty({ description: 'Original filename' })
  originalFilename: string;

  @ApiProperty({ description: 'File format' })
  format: string;

  @ApiProperty({ description: 'Resource type' })
  resourceType: CloudinaryResourceType;

  @ApiProperty({ description: 'File size in bytes' })
  bytes: number;

  @ApiPropertyOptional({ description: 'Width (for images/videos)' })
  width?: number;

  @ApiPropertyOptional({ description: 'Height (for images/videos)' })
  height?: number;

  @ApiPropertyOptional({ description: 'Duration in seconds (for videos)' })
  duration?: number;

  @ApiProperty({ description: 'Created at timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Folder path in Cloudinary' })
  folder: string;

  @ApiPropertyOptional({ description: 'Placeholder URL for lazy loading' })
  placeholder?: string;
}

/**
 * Response DTO for multiple file upload
 */
export class MultipleUploadResponseDto {
  @ApiProperty({
    description: 'Successfully uploaded files',
    type: [UploadResponseDto],
  })
  successful: UploadResponseDto[];

  @ApiProperty({
    description: 'Failed uploads with error messages',
    type: 'array',
  })
  failed: { filename: string; error: string }[];

  @ApiProperty({ description: 'Total files processed' })
  total: number;

  @ApiProperty({ description: 'Number of successful uploads' })
  successCount: number;

  @ApiProperty({ description: 'Number of failed uploads' })
  failedCount: number;
}

/**
 * DTO for delete request
 */
export class DeleteFileDto {
  @ApiProperty({ description: 'Public ID of the file to delete' })
  @IsString()
  publicId: string;

  @ApiPropertyOptional({
    enum: ['image', 'video', 'raw'],
    description: 'Resource type',
  })
  @IsOptional()
  @IsString()
  resourceType?: CloudinaryResourceType;
}

/**
 * DTO for bulk delete request
 */
export class BulkDeleteDto {
  @ApiProperty({
    description: 'Array of public IDs to delete',
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  publicIds: string[];

  @ApiPropertyOptional({
    enum: ['image', 'video', 'raw'],
    description: 'Resource type',
  })
  @IsOptional()
  @IsString()
  resourceType?: CloudinaryResourceType;
}

/**
 * Response DTO for delete operation
 */
export class DeleteResponseDto {
  @ApiProperty({ description: 'Public ID of deleted resource' })
  publicId: string;

  @ApiProperty({ description: 'Delete result', enum: ['ok', 'not found'] })
  result: 'ok' | 'not found';
}

/**
 * DTO for URL generation
 */
export class GenerateUrlDto {
  @ApiProperty({ description: 'Public ID of the resource' })
  @IsString()
  publicId: string;

  @ApiPropertyOptional({
    enum: ['image', 'video', 'raw'],
    description: 'Resource type',
  })
  @IsOptional()
  @IsString()
  resourceType?: CloudinaryResourceType;

  @ApiPropertyOptional({ description: 'Width for transformation' })
  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => parseInt(value, 10))
  width?: number;

  @ApiPropertyOptional({ description: 'Height for transformation' })
  @IsOptional()
  @IsNumber()
  @Transform(({ value }) => parseInt(value, 10))
  height?: number;

  @ApiPropertyOptional({
    description: 'Crop mode',
    enum: ['scale', 'fit', 'fill', 'pad', 'thumb', 'crop'],
  })
  @IsOptional()
  @IsString()
  crop?: CloudinaryTransformation['crop'];

  @ApiPropertyOptional({
    description: 'Quality (1-100 or auto)',
  })
  @IsOptional()
  @IsString()
  quality?: string;

  @ApiPropertyOptional({
    description: 'Output format',
    enum: ['jpg', 'png', 'gif', 'webp', 'avif', 'auto'],
  })
  @IsOptional()
  @IsString()
  format?: string;
}

/**
 * Response DTO for URL generation
 */
export class GeneratedUrlDto {
  @ApiProperty({ description: 'Generated URL' })
  url: string;

  @ApiProperty({ description: 'Public ID' })
  publicId: string;

  @ApiPropertyOptional({ description: 'Applied transformations' })
  transformation?: CloudinaryTransformation;
}

/**
 * DTO for getting folder info
 */
export class FolderInfoDto {
  @ApiProperty({ description: 'Folder name' })
  name: string;

  @ApiProperty({ description: 'Full folder path' })
  path: string;

  @ApiProperty({ description: 'Number of resources in folder' })
  resourceCount: number;
}
