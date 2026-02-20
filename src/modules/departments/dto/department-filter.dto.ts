import { IsOptional, IsString, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@shared/dto/pagination.dto';

/**
 * Department Filter DTO
 * Extends PaginationDto with department-specific filters
 * Inherits page, pageSize, sortBy, sortOrder from PaginationDto
 * 
 * NOTE: isActive and isEmergency are kept as strings ('true'/'false') because
 * enableImplicitConversion in ValidationPipe incorrectly converts "false" string to true boolean.
 * The service layer handles the string-to-boolean conversion.
 */
export class DepartmentFilterDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Search by name (English or French)',
    example: 'Consultation',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by category',
    example: 'medical',
  })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({
    description: 'Filter by active status (as string: "true" or "false")',
    example: 'true',
    enum: ['true', 'false'],
  })
  @IsOptional()
  @IsIn(['true', 'false'])
  isActive?: string;

  @ApiPropertyOptional({
    description: 'Filter by emergency status (as string: "true" or "false")',
    example: 'false',
    enum: ['true', 'false'],
  })
  @IsOptional()
  @IsIn(['true', 'false'])
  isEmergency?: string;

  @ApiPropertyOptional({
    description: 'Filter by featured status (as string: "true" or "false")',
    example: 'true',
    enum: ['true', 'false'],
  })
  @IsOptional()
  @IsIn(['true', 'false'])
  isFeatured?: string;
}
