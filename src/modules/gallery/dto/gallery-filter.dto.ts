import { IsOptional, IsString, IsEnum, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@shared/dto/pagination.dto';
import { GalleryCategory } from '@shared/enums';

/**
 * Gallery Filter DTO
 * Extends PaginationDto with gallery-specific filters
 * Inherits page, pageSize, sortBy, sortOrder from PaginationDto
 * 
 * NOTE: Boolean filters (isActive) are kept as strings ('true'/'false')
 * because enableImplicitConversion in ValidationPipe incorrectly converts "false" string to true boolean.
 * The service layer handles the string-to-boolean conversion.
 */
export class GalleryFilterDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Search by title or description (English or French)',
    example: 'facilities',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by category',
    example: 'facilities',
    enum: GalleryCategory,
  })
  @IsOptional()
  @IsEnum(GalleryCategory)
  category?: GalleryCategory;

  @ApiPropertyOptional({
    description: 'Filter by active status (as string: "true" or "false")',
    example: 'true',
    enum: ['true', 'false'],
  })
  @IsOptional()
  @IsIn(['true', 'false'])
  isActive?: string;
}
