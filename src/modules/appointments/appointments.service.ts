import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';

import { BaseCrudService } from '@shared/services/base-crud.service';
import { Appointment } from './entities/appointment.entity';
import { AppointmentStatus } from '@shared/enums';
import { MailService } from '@shared/mail/mail.service';
import { AdminNotificationService } from '../notifications/admin-notification.service';
import { PaginationDto, PaginatedResult, createPaginatedResult } from '@shared/dto/pagination.dto';

@Injectable()
export class AppointmentsService extends BaseCrudService<Appointment> {
  constructor(
    @InjectRepository(Appointment)
    repository: Repository<Appointment>,
    private readonly mailService: MailService,
    private readonly adminNotificationService: AdminNotificationService,
  ) {
    super(repository);
  }

  /**
   * Get appointments with filters
   */
  async findWithFilters(
    pagination: PaginationDto,
    filters: {
      status?: AppointmentStatus;
      departmentId?: string;
      doctorId?: string;
      startDate?: Date;
      endDate?: Date;
      search?: string;
    },
  ): Promise<PaginatedResult<Appointment>> {
    const query = this.repository
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.department', 'dept')
      .leftJoinAndSelect('a.doctor', 'doc')
      .orderBy('a.createdAt', 'DESC');

    if (filters.status) {
      query.andWhere('a.status = :status', { status: filters.status });
    }

    if (filters.departmentId) {
      query.andWhere('a.departmentId = :deptId', { deptId: filters.departmentId });
    }

    if (filters.doctorId) {
      query.andWhere('a.doctorId = :docId', { docId: filters.doctorId });
    }

    if (filters.startDate && filters.endDate) {
      query.andWhere('a.date BETWEEN :start AND :end', {
        start: filters.startDate,
        end: filters.endDate,
      });
    } else if (filters.startDate) {
      query.andWhere('a.date >= :start', { start: filters.startDate });
    } else if (filters.endDate) {
      query.andWhere('a.date <= :end', { end: filters.endDate });
    }

    if (filters.search) {
      query.andWhere(
        '(a.patientName ILIKE :search OR a.email ILIKE :search OR a.phone ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    const [items, total] = await query
      .skip(pagination.skip)
      .take(pagination.take)
      .getManyAndCount();

    return createPaginatedResult(items, total, pagination);
  }

  /**
   * Submit new appointment request (public)
   */
  async submit(data: Partial<Appointment>): Promise<Appointment> {
    const appointment = await this.create(data);

    // Load appointment with relations for email
    const appointmentWithRelations = await this.repository.findOne({
      where: { id: appointment.id },
      relations: ['department', 'doctor'],
    });

    // Ensure date is converted to string properly
    const dateStr = appointment.date instanceof Date 
      ? appointment.date.toISOString() 
      : String(appointment.date);

    // Send acknowledgment email to patient
    try {
      await this.mailService.sendAppointmentSubmissionAcknowledgment(
        appointment.email,
        {
          patientName: appointment.patientName,
          date: dateStr,
          department: appointmentWithRelations?.department?.nameFr,
          doctor: appointmentWithRelations?.doctor?.name,
        },
      );
    } catch (error) {
      console.error('Failed to send appointment submission acknowledgment email:', error);
      // Don't throw - appointment is still created even if email fails
    }

    // Send real-time notification to all admins
    try {
      await this.adminNotificationService.notifyNewAppointment({
        patientName: appointment.patientName,
        patientEmail: appointment.email,
        date: dateStr,
        department: appointmentWithRelations?.department?.nameFr,
      });
    } catch (error) {
      console.error('Failed to send admin notification:', error);
      // Don't throw - appointment is still created even if notification fails
    }

    return appointment;
  }

  /**
   * Validate appointment
   */
  async validate(
    id: string,
    notes: string,
    processedBy: string,
  ): Promise<Appointment> {
    // Load appointment with relations for email
    const appointment = await this.repository.findOne({
      where: { id },
      relations: ['department', 'doctor'],
    });

    if (!appointment) {
      throw new BadRequestException('Rendez-vous non trouvé');
    }

    if (appointment.status !== AppointmentStatus.PENDING) {
      throw new BadRequestException('Cette demande a déjà été traitée');
    }

    appointment.status = AppointmentStatus.VALIDATED;
    appointment.notes = notes;
    appointment.processedBy = processedBy;
    appointment.processedAt = new Date();

    const savedAppointment = await this.repository.save(appointment);

    // Send confirmation email to patient
    try {
      // Ensure date is converted to string properly (might be string or Date from DB)
      const dateStr = appointment.date instanceof Date 
        ? appointment.date.toISOString() 
        : String(appointment.date);
      
      await this.mailService.sendAppointmentConfirmation(appointment.email, {
        patientName: appointment.patientName,
        date: dateStr,
        department: appointment.department?.nameFr,
        doctor: appointment.doctor?.name,
        notes: notes,
      });
    } catch (error) {
      console.error('Failed to send appointment confirmation email:', error);
      // Don't throw - appointment is still validated even if email fails
    }

    return savedAppointment;
  }

  /**
   * Reject appointment
   */
  async reject(
    id: string,
    reason: string,
    processedBy: string,
  ): Promise<Appointment> {
    // Load appointment with relations for email
    const appointment = await this.repository.findOne({
      where: { id },
      relations: ['department', 'doctor'],
    });

    if (!appointment) {
      throw new BadRequestException('Rendez-vous non trouvé');
    }

    if (appointment.status !== AppointmentStatus.PENDING) {
      throw new BadRequestException('Cette demande a déjà été traitée');
    }

    appointment.status = AppointmentStatus.REJECTED;
    appointment.notes = reason;
    appointment.processedBy = processedBy;
    appointment.processedAt = new Date();

    const savedAppointment = await this.repository.save(appointment);

    // Send rejection email to patient
    try {
      // Ensure date is converted to string properly (might be string or Date from DB)
      const dateStr = appointment.date instanceof Date 
        ? appointment.date.toISOString() 
        : String(appointment.date);
      
      await this.mailService.sendAppointmentRejection(appointment.email, {
        patientName: appointment.patientName,
        date: dateStr,
        department: appointment.department?.nameFr,
        reason: reason,
      });
    } catch (error) {
      console.error('Failed to send appointment rejection email:', error);
      // Don't throw - appointment is still rejected even if email fails
    }

    return savedAppointment;
  }

  /**
   * Complete appointment
   */
  async complete(
    id: string,
    notes: string | undefined,
    processedBy: string,
  ): Promise<Appointment> {
    const appointment = await this.findById(id);

    if (appointment.status !== AppointmentStatus.VALIDATED) {
      throw new BadRequestException('Seuls les rendez-vous validés peuvent être marqués comme terminés');
    }

    appointment.status = AppointmentStatus.COMPLETED;
    if (notes) {
      appointment.notes = notes;
    }
    appointment.processedBy = processedBy;
    appointment.processedAt = new Date();

    return this.repository.save(appointment);
  }

  /**
   * Cancel appointment
   */
  async cancel(
    id: string,
    reason: string | undefined,
    processedBy: string,
  ): Promise<Appointment> {
    // Load appointment with relations for email
    const appointment = await this.repository.findOne({
      where: { id },
      relations: ['department', 'doctor'],
    });

    if (!appointment) {
      throw new BadRequestException('Rendez-vous non trouvé');
    }

    if (appointment.status === AppointmentStatus.COMPLETED) {
      throw new BadRequestException('Un rendez-vous terminé ne peut pas être annulé');
    }

    if (appointment.status === AppointmentStatus.CANCELLED) {
      throw new BadRequestException('Ce rendez-vous est déjà annulé');
    }

    appointment.status = AppointmentStatus.CANCELLED;
    if (reason) {
      appointment.notes = reason;
    }
    appointment.processedBy = processedBy;
    appointment.processedAt = new Date();

    const savedAppointment = await this.repository.save(appointment);

    // Send cancellation email to patient
    try {
      // Ensure date is converted to string properly (might be string or Date from DB)
      const dateStr = appointment.date instanceof Date 
        ? appointment.date.toISOString() 
        : String(appointment.date);
      
      await this.mailService.sendAppointmentCancellation(appointment.email, {
        patientName: appointment.patientName,
        date: dateStr,
        department: appointment.department?.nameFr,
        reason: reason,
      });
    } catch (error) {
      console.error('Failed to send appointment cancellation email:', error);
      // Don't throw - appointment is still cancelled even if email fails
    }

    return savedAppointment;
  }

  /**
   * Get statistics
   */
  async getStats(): Promise<{
    total: number;
    pending: number;
    validated: number;
    rejected: number;
    completed: number;
    cancelled: number;
    today: number;
    thisWeek: number;
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    weekAgo.setHours(0, 0, 0, 0);

    const [total, pending, validated, rejected, completed, cancelled, todayCount, weekCount] =
      await Promise.all([
        this.repository.count(),
        this.repository.count({ where: { status: AppointmentStatus.PENDING } }),
        this.repository.count({ where: { status: AppointmentStatus.VALIDATED } }),
        this.repository.count({ where: { status: AppointmentStatus.REJECTED } }),
        this.repository.count({ where: { status: AppointmentStatus.COMPLETED } }),
        this.repository.count({ where: { status: AppointmentStatus.CANCELLED } }),
        this.repository.count({
          where: { createdAt: Between(today, new Date()) },
        }),
        this.repository.count({
          where: { createdAt: Between(weekAgo, new Date()) },
        }),
      ]);

    return {
      total,
      pending,
      validated,
      rejected,
      completed,
      cancelled,
      today: todayCount,
      thisWeek: weekCount,
    };
  }
}
