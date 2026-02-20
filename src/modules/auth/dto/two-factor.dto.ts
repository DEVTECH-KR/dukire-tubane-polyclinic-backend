import { IsNotEmpty, IsOptional, IsString, Length, Matches, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Verify 2FA Code DTO
 */
export class Verify2FADto {
  @ApiProperty({
    description: '6-digit TOTP code from authenticator app',
    example: '123456',
  })
  @IsString()
  @IsNotEmpty({ message: 'Le code de vérification est requis' })
  @Length(6, 6, { message: 'Le code doit contenir exactement 6 chiffres' })
  @Matches(/^\d{6}$/, { message: 'Le code doit contenir uniquement des chiffres' })
  code: string;

  @ApiProperty({
    description: 'Pending token from login response (if verifying during login)',
    required: false,
  })
  @IsOptional()
  @IsString()
  pendingToken?: string;
}

/**
 * Verify Backup Code DTO
 */
export class VerifyBackupCodeDto {
  @ApiProperty({
    description: 'Backup code in format XXXX-XXXX-XXXX',
    example: 'AB12-CD34-EF56',
  })
  @IsString()
  @IsNotEmpty({ message: 'Le code de secours est requis' })
  @Matches(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/, {
    message: 'Format de code invalide (XXXX-XXXX-XXXX)',
  })
  backupCode: string;

  @ApiProperty({
    description: 'Pending token from login response',
  })
  @IsString()
  @IsNotEmpty()
  pendingToken: string;
}

/**
 * 2FA Setup Response DTO
 */
export class TwoFactorSetupResponseDto {
  @ApiProperty({
    description: 'Secret key for manual entry',
    example: 'JBSWY3DPEHPK3PXP',
  })
  secret: string;

  @ApiProperty({
    description: 'QR code as base64 data URL',
    example: 'data:image/png;base64,iVBORw0KGgo...',
  })
  qrCode: string;

  @ApiProperty({
    description: 'OTP Auth URL for QR code',
    example: 'otpauth://totp/Polyclinique:admin@example.com?secret=...',
  })
  otpAuthUrl: string;
}

/**
 * 2FA Enable Response with Backup Codes
 */
export class TwoFactorEnabledResponseDto {
  @ApiProperty({
    description: 'Success message',
    example: 'Authentification à deux facteurs activée avec succès',
  })
  message: string;

  @ApiProperty({
    description: 'Backup codes for recovery',
    example: ['AB12-CD34-EF56', 'GH78-IJ90-KL12'],
  })
  backupCodes: string[];
}

/**
 * Disable 2FA DTO
 */
export class Disable2FADto {
  @ApiProperty({
    description: 'Current password for verification',
    example: 'currentPassword123',
  })
  @IsString()
  @IsNotEmpty({ message: 'Le mot de passe est requis' })
  @MinLength(8, { message: 'Le mot de passe doit contenir au moins 8 caractères' })
  password: string;
}
