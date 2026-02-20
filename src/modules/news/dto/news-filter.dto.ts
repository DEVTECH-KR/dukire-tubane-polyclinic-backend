import { IsOptional, IsString, IsIn, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@shared/dto/pagination.dto';
import { NewsCategory, NewsStatus, NewsPriority } from '@shared/enums';

/**
 * News Filter DTO
 * Extends PaginationDto with news-specific filters
 * Inherits page, pageSize, sortBy, sortOrder from PaginationDto
 */
export class NewsFilterDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Search by title or content (English or French)',
    example: 'santé',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by category',
    enum: NewsCategory,
  })
  @IsOptional()
  @IsEnum(NewsCategory)
  category?: NewsCategory;

  @ApiPropertyOptional({
    description: 'Filter by status',
    enum: NewsStatus,
  })
  @IsOptional()
  @IsEnum(NewsStatus)
  status?: NewsStatus;

  @ApiPropertyOptional({
    description: 'Filter by priority',
    enum: NewsPriority,
  })
  @IsOptional()
  @IsEnum(NewsPriority)
  priority?: NewsPriority;

  @ApiPropertyOptional({
    description: 'Filter by featured status (as string: "true" or "false")',
    example: 'true',
    enum: ['true', 'false'],
  })
  @IsOptional()
  @IsIn(['true', 'false'])
  featured?: string;

  @ApiPropertyOptional({
    description: 'Filter by tag',
    example: 'covid',
  })
  @IsOptional()
  @IsString()
  tag?: string;
}
