import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@shared/entities/base.entity';
import { Department } from '@modules/departments/entities/department.entity';
import { Doctor } from '@modules/doctors/entities/doctor.entity';
import { AppointmentStatus } from '@shared/enums';

/**
 * Appointment Request Entity
 * Aligned with frontend AppointmentRequest type
 */
@Entity('appointments')
export class Appointment extends BaseEntity {
  @Column({ name: 'patient_name' })
  patientName: string;

  @Column()
  email: string;

  @Column()
  phone: string;

  @Column({ name: 'department_id', nullable: true })
  departmentId: string;

  @ManyToOne(() => Department, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'department_id' })
  department: Department;

  @Column({ name: 'doctor_id', nullable: true })
  doctorId: string;

  @ManyToOne(() => Doctor, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'doctor_id' })
  doctor: Doctor;

  @Column({ type: 'date' })
  date: Date;

  @Column({ nullable: true })
  time: string;

  @Column('text', { nullable: true })
  message: string;

  @Column({
    type: 'enum',
    enum: AppointmentStatus,
    default: AppointmentStatus.PENDING,
  })
  status: AppointmentStatus;

  @Column('text', { nullable: true })
  notes: string;

  @Column({ name: 'processed_at', type: 'timestamp', nullable: true })
  processedAt: Date;

  @Column({ name: 'processed_by', nullable: true })
  processedBy: string;
}
