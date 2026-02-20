import { IsOptional, IsString, IsEnum, IsIn } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@shared/dto/pagination.dto';
import { FAQCategory } from '@shared/enums';

/**
 * FAQ Filter DTO
 * Extends PaginationDto with FAQ-specific filters
 * Inherits page, pageSize, sortBy, sortOrder from PaginationDto
 * 
 * NOTE: Boolean filters (isActive) are kept as strings ('true'/'false')
 * because enableImplicitConversion in ValidationPipe incorrectly converts "false" string to true boolean.
 * The service layer handles the string-to-boolean conversion.
 */
export class FAQFilterDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Search by question or answer (English or French)',
    example: 'appointment',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by category',
    example: 'general',
    enum: FAQCategory,
  })
  @IsOptional()
  @IsEnum(FAQCategory)
  category?: FAQCategory;

  @ApiPropertyOptional({
    description: 'Filter by active status (as string: "true" or "false")',
    example: 'true',
    enum: ['true', 'false'],
  })
  @IsOptional()
  @IsIn(['true', 'false'])
  isActive?: string;
}
