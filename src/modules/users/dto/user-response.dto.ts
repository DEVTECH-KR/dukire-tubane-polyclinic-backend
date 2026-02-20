import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AdminRole, Permission } from '@shared/enums';
import { Exclude, Expose } from 'class-transformer';

/**
 * User Response DTO
 * Aligned with frontend AdminUser interface
 */
@Exclude()
export class UserResponseDto {
  @Expose()
  @ApiProperty({ description: 'User ID' })
  id: string;

  @Expose()
  @ApiProperty({ description: 'User email' })
  email: string;

  @Expose()
  @ApiProperty({ description: 'User first name' })
  firstName: string;

  @Expose()
  @ApiProperty({ description: 'User last name' })
  lastName: string;

  @Expose()
  @ApiProperty({ description: 'User phone number' })
  phone: string;

  @Expose()
  @ApiPropertyOptional({ description: 'User avatar URL' })
  avatar?: string;

  @Expose()
  @ApiProperty({ description: 'User role', enum: AdminRole })
  role: AdminRole;

  @Expose()
  @ApiProperty({ description: 'User permissions', type: [String] })
  permissions: Permission[];

  @Expose()
  @ApiProperty({ description: 'Whether user is active' })
  isActive: boolean;

  @Expose()
  @ApiProperty({ description: 'Whether 2FA is enabled' })
  twoFactorEnabled: boolean;

  @Expose()
  @ApiPropertyOptional({ description: 'Last login timestamp' })
  lastLogin?: Date;

  @Expose()
  @ApiProperty({ description: 'Created timestamp' })
  createdAt: Date;

  @Expose()
  @ApiProperty({ description: 'Updated timestamp' })
  updatedAt: Date;

  // Excluded fields (not sent to frontend)
  @Exclude()
  passwordHash: string;

  @Exclude()
  twoFactorSecret: string;

  @Exclude()
  backupCodes: string[];
}
