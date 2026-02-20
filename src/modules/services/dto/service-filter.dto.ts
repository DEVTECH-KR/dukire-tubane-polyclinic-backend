import { IsOptional, IsString, IsEnum, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@shared/dto/pagination.dto';
import { ServiceCategory } from '@shared/enums';

/**
 * Service Filter DTO
 * Extends PaginationDto with service-specific filters
 * Inherits page, pageSize, sortBy, sortOrder from PaginationDto
 * 
 * NOTE: Boolean filters (isActive, isFeatured, isAvailable24h) are kept as strings ('true'/'false')
 * because enableImplicitConversion in ValidationPipe incorrectly converts "false" string to true boolean.
 * The service layer handles the string-to-boolean conversion.
 */
export class ServiceFilterDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Search by name or description (English or French)',
    example: 'Consultation',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by category',
    example: 'primary-care',
    enum: ServiceCategory,
  })
  @IsOptional()
  @IsEnum(ServiceCategory)
  category?: ServiceCategory;

  @ApiPropertyOptional({
    description: 'Filter by active status (as string: "true" or "false")',
    example: 'true',
    enum: ['true', 'false'],
  })
  @IsOptional()
  @IsIn(['true', 'false'])
  isActive?: string;

  @ApiPropertyOptional({
    description: 'Filter by featured status (as string: "true" or "false")',
    example: 'false',
    enum: ['true', 'false'],
  })
  @IsOptional()
  @IsIn(['true', 'false'])
  isFeatured?: string;

  @ApiPropertyOptional({
    description: 'Filter by 24h availability (as string: "true" or "false")',
    example: 'false',
    enum: ['true', 'false'],
  })
  @IsOptional()
  @IsIn(['true', 'false'])
  isAvailable24h?: string;
}
