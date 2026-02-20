import { IsEmail, IsNotEmpty, IsString, MinLength, IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Login Request DTO
 */
export class LoginDto {
  @ApiProperty({
    description: 'User email address',
    example: 'admin@dukiretubane.bi',
  })
  @IsEmail({}, { message: 'Veuillez fournir une adresse email valide' })
  @IsNotEmpty({ message: 'L\'email est requis' })
  email: string;

  @ApiProperty({
    description: 'User password',
    example: 'password123',
    minLength: 8,
  })
  @IsString()
  @IsNotEmpty({ message: 'Le mot de passe est requis' })
  @MinLength(8, { message: 'Le mot de passe doit contenir au moins 8 caractères' })
  password: string;

  @ApiPropertyOptional({
    description: 'Remember user session for longer period',
    example: true,
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  rememberMe?: boolean;
}

/**
 * Login Response DTO
 */
export class LoginResponseDto {
  @ApiProperty({
    description: 'JWT access token',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  accessToken: string;

  @ApiProperty({
    description: 'Refresh token',
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  })
  refreshToken: string;

  @ApiProperty({
    description: 'User information',
  })
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string;
    avatar?: string;
    role: string;
    permissions: string[];
    isActive: boolean;
    twoFactorEnabled: boolean;
    lastLogin?: Date;
    createdAt: Date;
    updatedAt: Date;
  };
}

/**
 * Pending 2FA Login Response
 */
export class Pending2FAResponseDto {
  @ApiProperty({
    description: 'Indicates 2FA is required',
    example: true,
  })
  requiresTwoFactor: boolean;

  @ApiProperty({
    description: 'Temporary token for 2FA verification',
    example: 'pending-token-123...',
  })
  pendingToken: string;
}
