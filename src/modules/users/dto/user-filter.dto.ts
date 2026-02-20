import { IsOptional, IsEnum, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@shared/dto/pagination.dto';
import { AdminRole } from '@shared/enums';

/**
 * User Filter DTO
 * Extends pagination with filtering capabilities for admin user listing
 * Inherits page, pageSize, sortBy, sortOrder from PaginationDto
 */
export class UserFilterDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Filter by role',
    enum: AdminRole,
    example: 'admin',
  })
  @IsOptional()
  @IsEnum(AdminRole, { message: 'Le rôle doit être valide' })
  role?: AdminRole;

  @ApiPropertyOptional({
    description: 'Filter by active status',
    enum: ['active', 'inactive', 'all'],
    example: 'active',
  })
  @IsOptional()
  @IsString()
  status?: 'active' | 'inactive' | 'all';

  @ApiPropertyOptional({
    description: 'Search term for name or email',
    example: 'john',
  })
  @IsOptional()
  @IsString()
  search?: string;
}
