import { IsOptional, IsString, IsIn, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@shared/dto/pagination.dto';

/**
 * Doctor Filter DTO
 * Extends PaginationDto with doctor-specific filters
 * Inherits page, pageSize, sortBy, sortOrder from PaginationDto
 * 
 * NOTE: Boolean filters (isActive, isAvailable, isSenior) are kept as strings ('true'/'false')
 * because enableImplicitConversion in ValidationPipe incorrectly converts "false" string to true boolean.
 * The service layer handles the string-to-boolean conversion.
 */
export class DoctorFilterDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Search by name, specialty, or credentials (English or French)',
    example: 'cardiologue',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    description: 'Filter by department ID',
    example: 'uuid-here',
  })
  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional({
    description: 'Filter by active status (as string: "true" or "false")',
    example: 'true',
    enum: ['true', 'false'],
  })
  @IsOptional()
  @IsIn(['true', 'false'])
  isActive?: string;

  @ApiPropertyOptional({
    description: 'Filter by availability status (as string: "true" or "false")',
    example: 'true',
    enum: ['true', 'false'],
  })
  @IsOptional()
  @IsIn(['true', 'false'])
  isAvailable?: string;

  @ApiPropertyOptional({
    description: 'Filter by senior status (as string: "true" or "false")',
    example: 'true',
    enum: ['true', 'false'],
  })
  @IsOptional()
  @IsIn(['true', 'false'])
  isSenior?: string;
}
