import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { AppointmentsService } from './appointments.service';
import { Appointment } from './entities/appointment.entity';
import {
  AdminAppointmentFilterDto,
  SubmitAppointmentDto,
  ValidateAppointmentDto,
  RejectAppointmentDto,
  CompleteAppointmentDto,
  CancelAppointmentDto,
} from './dto';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { Public } from '@common/decorators/public.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { Permissions } from '@common/decorators/permissions.decorator';
import { Permission } from '@shared/enums';
import { PaginatedResult } from '@shared/dto/pagination.dto';
import { User } from '@modules/auth/entities/user.entity';

@ApiTags('Appointments')
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly service: AppointmentsService) {}

  @Post()
  @Public()
  @Throttle({ default: { limit: 3, ttl: 3600000 } }) // 3 per hour
  @ApiOperation({ summary: 'Submit appointment request (public)' })
  async submit(@Body() data: SubmitAppointmentDto): Promise<Appointment> {
    // Convert date string to Date object
    const appointmentData: Partial<Appointment> = {
      ...data,
      date: new Date(data.date),
    };
    return this.service.submit(appointmentData);
  }
}

@ApiTags('Appointments')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/appointments')
export class AdminAppointmentsController {
  constructor(private readonly service: AppointmentsService) {}

  @Get()
  @Permissions(Permission.APPOINTMENTS_VIEW)
  @ApiOperation({ summary: 'Get all appointments (admin)' })
  async findAll(
    @Query() filters: AdminAppointmentFilterDto,
  ): Promise<PaginatedResult<Appointment>> {
    return this.service.findWithFilters(filters, {
      status: filters.status,
      departmentId: filters.departmentId,
      doctorId: filters.doctorId,
      startDate: filters.startDate ? new Date(filters.startDate) : undefined,
      endDate: filters.endDate ? new Date(filters.endDate) : undefined,
      search: filters.search,
    });
  }

  @Get('stats')
  @Permissions(Permission.APPOINTMENTS_VIEW)
  @ApiOperation({ summary: 'Get appointment statistics' })
  async getStats() {
    return this.service.getStats();
  }

  @Get(':id')
  @Permissions(Permission.APPOINTMENTS_VIEW)
  @ApiOperation({ summary: 'Get appointment by ID' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<Appointment> {
    return this.service.findById(id);
  }

  @Put(':id/validate')
  @Permissions(Permission.APPOINTMENTS_EDIT)
  @ApiOperation({ summary: 'Validate appointment' })
  async validate(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: ValidateAppointmentDto,
    @CurrentUser() user: User,
  ): Promise<Appointment> {
    return this.service.validate(id, data.notes || '', user.id);
  }

  @Put(':id/reject')
  @Permissions(Permission.APPOINTMENTS_EDIT)
  @ApiOperation({ summary: 'Reject appointment' })
  async reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: RejectAppointmentDto,
    @CurrentUser() user: User,
  ): Promise<Appointment> {
    return this.service.reject(id, data.reason, user.id);
  }

  @Put(':id/complete')
  @Permissions(Permission.APPOINTMENTS_EDIT)
  @ApiOperation({ summary: 'Mark appointment as completed' })
  async complete(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: CompleteAppointmentDto,
    @CurrentUser() user: User,
  ): Promise<Appointment> {
    return this.service.complete(id, data.notes, user.id);
  }

  @Put(':id/cancel')
  @Permissions(Permission.APPOINTMENTS_EDIT)
  @ApiOperation({ summary: 'Cancel appointment' })
  async cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: CancelAppointmentDto,
    @CurrentUser() user: User,
  ): Promise<Appointment> {
    return this.service.cancel(id, data.reason, user.id);
  }

  @Delete(':id')
  @Permissions(Permission.APPOINTMENTS_DELETE)
  @ApiOperation({ summary: 'Delete appointment' })
  async delete(@Param('id', ParseUUIDPipe) id: string): Promise<{ message: string }> {
    await this.service.delete(id);
    return { message: 'Rendez-vous supprimé avec succès' };
  }
}
