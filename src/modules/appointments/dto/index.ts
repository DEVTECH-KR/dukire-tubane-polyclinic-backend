import { IsOptional, IsString, IsEnum, IsUUID, IsDateString, IsEmail, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@shared/dto/pagination.dto';
import { AppointmentStatus } from '@shared/enums';

/**
 * DTO for filtering appointments (admin)
 */
export class AdminAppointmentFilterDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Filter by status', enum: AppointmentStatus })
  @IsOptional()
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;

  @ApiPropertyOptional({ description: 'Filter by department ID' })
  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional({ description: 'Filter by doctor ID' })
  @IsOptional()
  @IsUUID()
  doctorId?: string;

  @ApiPropertyOptional({ description: 'Start date for date range filter' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for date range filter' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Search in patient name, email, phone' })
  @IsOptional()
  @IsString()
  search?: string;
}

/**
 * DTO for submitting an appointment request (public)
 */
export class SubmitAppointmentDto {
  @ApiProperty({ description: 'Patient name' })
  @IsString()
  patientName: string;

  @ApiProperty({ description: 'Patient email' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'Patient phone' })
  @IsString()
  phone: string;

  @ApiPropertyOptional({ description: 'Department ID' })
  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @ApiPropertyOptional({ description: 'Doctor ID' })
  @IsOptional()
  @IsUUID()
  doctorId?: string;

  @ApiProperty({ description: 'Preferred date' })
  @IsDateString()
  date: string;

  @ApiPropertyOptional({ description: 'Preferred time' })
  @IsOptional()
  @IsString()
  time?: string;

  @ApiPropertyOptional({ description: 'Message/reason for appointment' })
  @IsOptional()
  @IsString()
  message?: string;

  @ApiPropertyOptional({ description: 'Is this a first visit?' })
  @IsOptional()
  @IsBoolean()
  isFirstVisit?: boolean;
}

/**
 * DTO for validating an appointment
 */
export class ValidateAppointmentDto {
  @ApiPropertyOptional({ description: 'Notes for the validation' })
  @IsOptional()
  @IsString()
  notes?: string;
}

/**
 * DTO for rejecting an appointment
 */
export class RejectAppointmentDto {
  @ApiProperty({ description: 'Reason for rejection' })
  @IsString()
  reason: string;
}

/**
 * DTO for completing an appointment
 */
export class CompleteAppointmentDto {
  @ApiPropertyOptional({ description: 'Notes for completion' })
  @IsOptional()
  @IsString()
  notes?: string;
}

/**
 * DTO for cancelling an appointment
 */
export class CancelAppointmentDto {
  @ApiPropertyOptional({ description: 'Reason for cancellation' })
  @IsOptional()
  @IsString()
  reason?: string;
}
