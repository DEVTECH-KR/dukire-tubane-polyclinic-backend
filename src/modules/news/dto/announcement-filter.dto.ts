import { IsOptional, IsString, IsIn, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@shared/dto/pagination.dto';
import { AnnouncementType } from '@shared/enums';

/**
 * Announcement Filter DTO
 * Extends PaginationDto with announcement-specific filters
 * Inherits page, pageSize, sortBy, sortOrder from PaginationDto
 */
export class AnnouncementFilterDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Search by title or content (English or French)',
    example: 'important',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by type',
    enum: AnnouncementType,
  })
  @IsOptional()
  @IsEnum(AnnouncementType)
  type?: AnnouncementType;

  @ApiPropertyOptional({
    description: 'Filter by active status (as string: "true" or "false")',
    example: 'true',
    enum: ['true', 'false'],
  })
  @IsOptional()
  @IsIn(['true', 'false'])
  active?: string;
}
