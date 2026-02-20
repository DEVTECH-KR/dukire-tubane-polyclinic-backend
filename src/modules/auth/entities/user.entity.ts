import {
  Entity,
  Column,
  BeforeInsert,
  BeforeUpdate,
  OneToMany,
} from 'typeorm';
import * as bcrypt from 'bcrypt';
import { BaseEntity } from '@shared/entities/base.entity';
import { AdminRole, Permission } from '@shared/enums';
import { Exclude } from 'class-transformer';

/**
 * Admin User Entity
 * Stores admin users with roles and permissions
 */
@Entity('admin_users')
export class User extends BaseEntity {
  @Column({ unique: true })
  email: string;

  @Column()
  @Exclude()
  passwordHash: string;

  @Column({ name: 'first_name' })
  firstName: string;

  @Column({ name: 'last_name' })
  lastName: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  avatar: string;

  @Column({
    type: 'enum',
    enum: AdminRole,
    default: AdminRole.VIEWER,
  })
  role: AdminRole;

  @Column('simple-array', { default: '' })
  permissions: Permission[];

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'two_factor_enabled', default: false })
  twoFactorEnabled: boolean;

  @Column({ name: 'two_factor_secret', type: 'varchar', nullable: true })
  @Exclude()
  twoFactorSecret: string | null;

  @Column('simple-array', { name: 'backup_codes', default: '' })
  @Exclude()
  backupCodes: string[];

  @Column({ name: 'last_login', type: 'timestamp', nullable: true })
  lastLogin: Date;

  @Column({ name: 'password_changed_at', type: 'timestamp', nullable: true })
  passwordChangedAt: Date;

  // Virtual property for password (not stored in DB)
  password: string;

  @BeforeInsert()
  @BeforeUpdate()
  async hashPassword() {
    if (this.password) {
      this.passwordHash = await bcrypt.hash(this.password, 12);
      this.passwordChangedAt = new Date();
    }
  }

  /**
   * Validate password
   */
  async validatePassword(password: string): Promise<boolean> {
    return bcrypt.compare(password, this.passwordHash);
  }

  /**
   * Check if user has specific permission
   */
  hasPermission(permission: Permission): boolean {
    if (this.role === AdminRole.SUPER_ADMIN) {
      return true;
    }
    return this.permissions.includes(permission);
  }

  /**
   * Check if user has any of the given permissions
   */
  hasAnyPermission(permissions: Permission[]): boolean {
    if (this.role === AdminRole.SUPER_ADMIN) {
      return true;
    }
    return permissions.some((p) => this.permissions.includes(p));
  }

  /**
   * Check if user has all of the given permissions
   */
  hasAllPermissions(permissions: Permission[]): boolean {
    if (this.role === AdminRole.SUPER_ADMIN) {
      return true;
    }
    return permissions.every((p) => this.permissions.includes(p));
  }

  /**
   * Get full name
   */
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }
}
