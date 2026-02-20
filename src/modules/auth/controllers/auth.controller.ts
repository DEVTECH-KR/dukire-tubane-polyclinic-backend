import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  Req,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { Request } from 'express';
import { Throttle } from '@nestjs/throttler';

import { AuthService } from '../services/auth.service';
import { AppExceptions } from '@common/exceptions/app.exception';
import {
  LoginDto,
  LoginResponseDto,
  Pending2FAResponseDto,
  Verify2FADto,
  VerifyBackupCodeDto,
  TwoFactorSetupResponseDto,
  TwoFactorEnabledResponseDto,
  Disable2FADto,
  ForgotPasswordDto,
  ResetPasswordDto,
  VerifyResetTokenResponseDto,
} from '../dto';
import { User } from '../entities/user.entity';
import { Public } from '@common/decorators/public.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @Public()
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // 5 attempts per minute
  @ApiOperation({ summary: 'Login with email and password' })
  @ApiResponse({
    status: 200,
    description: 'Login successful or 2FA required',
    type: LoginResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async login(
    @Body() loginDto: LoginDto,
    @Req() req: Request,
  ): Promise<LoginResponseDto | Pending2FAResponseDto> {
    const userAgent = req.get('user-agent');
    const ipAddress = req.ip || req.socket.remoteAddress;
    return this.authService.login(loginDto, userAgent, ipAddress);
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Logout and invalidate refresh token' })
  @ApiResponse({ status: 200, description: 'Logout successful' })
  async logout(
    @CurrentUser() user: User,
    @Body('refreshToken') refreshToken: string | undefined,
    @Req() req: Request,
  ): Promise<{ message: string }> {
    const userAgent = req.get('user-agent');
    const ipAddress = req.ip || req.socket.remoteAddress;
    await this.authService.logout(user.id, refreshToken, userAgent, ipAddress);
    return { message: 'Déconnexion réussie' };
  }

  @Post('refresh')
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // 10 requests per minute
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        refreshToken: { type: 'string' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully' })
  @ApiResponse({ status: 401, description: 'Invalid or expired refresh token' })
  async refreshToken(
    @Body('refreshToken') refreshToken: string,
  ): Promise<{ accessToken: string }> {
    return this.authService.refreshAccessToken(refreshToken);
  }

  @Get('validate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Validate current JWT token' })
  @ApiResponse({ status: 200, description: 'Token is valid' })
  @ApiResponse({ status: 401, description: 'Token is invalid' })
  async validateToken(@CurrentUser() user: User): Promise<{
    valid: boolean;
    user: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      role: string;
      permissions: string[];
    };
  }> {
    return {
      valid: true,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        permissions: user.permissions,
      },
    };
  }

  // ==================== Two-Factor Authentication ====================

  @Post('2fa/setup')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Generate 2FA secret and QR code' })
  @ApiResponse({
    status: 200,
    description: '2FA setup data generated',
    type: TwoFactorSetupResponseDto,
  })
  async setup2FA(@CurrentUser() user: User): Promise<TwoFactorSetupResponseDto> {
    return this.authService.generate2FASecret(user);
  }

  @Post('2fa/enable')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Enable 2FA after verifying code' })
  @ApiResponse({
    status: 200,
    description: '2FA enabled successfully',
    type: TwoFactorEnabledResponseDto,
  })
  async enable2FA(
    @CurrentUser() user: User,
    @Body() dto: Verify2FADto,
  ): Promise<TwoFactorEnabledResponseDto> {
    return this.authService.enable2FA(user, dto.code);
  }

  @Post('2fa/verify')
  @Public()
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Verify 2FA code during login' })
  @ApiResponse({
    status: 200,
    description: '2FA verification successful',
    type: LoginResponseDto,
  })
  async verify2FA(@Body() dto: Verify2FADto): Promise<LoginResponseDto> {
    if (!dto.pendingToken) {
      throw new BadRequestException('Token pending requis');
    }
    return this.authService.verify2FACode(dto.pendingToken, dto.code);
  }

  @Post('2fa/backup')
  @Public()
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @ApiOperation({ summary: 'Verify backup code during login' })
  @ApiResponse({
    status: 200,
    description: 'Backup code verification successful',
    type: LoginResponseDto,
  })
  async verifyBackupCode(@Body() dto: VerifyBackupCodeDto): Promise<LoginResponseDto> {
    return this.authService.verifyBackupCode(dto.pendingToken, dto.backupCode);
  }

  @Post('2fa/disable')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Disable 2FA' })
  @ApiResponse({ status: 200, description: '2FA disabled successfully' })
  async disable2FA(
    @CurrentUser() user: User,
    @Body() dto: Disable2FADto,
  ): Promise<{ message: string }> {
    await this.authService.disable2FA(user, dto.password);
    return { message: 'Authentification à deux facteurs désactivée' };
  }

  // ==================== Password Reset ====================

  @Post('password/forgot')
  @Public()
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 3600000 } }) // 3 per hour
  @ApiOperation({ summary: 'Request password reset email' })
  @ApiResponse({
    status: 200,
    description: 'If email exists, reset link has been sent',
  })
  async forgotPassword(@Body() dto: ForgotPasswordDto): Promise<{ message: string }> {
    await this.authService.requestPasswordReset(dto.email);
    // Always return success to prevent email enumeration
    return {
      message:
        'Si cette adresse email existe dans notre système, vous recevrez un lien de réinitialisation.',
    };
  }

  @Get('password/verify-token')
  @Public()
  @ApiOperation({ summary: 'Verify password reset token' })
  @ApiResponse({
    status: 200,
    description: 'Token verification result',
    type: VerifyResetTokenResponseDto,
  })
  async verifyResetToken(
    @Query('token') token: string,
  ): Promise<VerifyResetTokenResponseDto> {
    return this.authService.verifyResetToken(token);
  }

  @Post('password/reset')
  @Public()
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 3600000 } })
  @ApiOperation({ summary: 'Reset password with token' })
  @ApiResponse({ status: 200, description: 'Password reset successful' })
  @ApiResponse({ status: 400, description: 'Invalid or expired token' })
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<{ message: string }> {
    if (dto.password !== dto.confirmPassword) {
      throw AppExceptions.passwordMismatch();
    }
    await this.authService.resetPassword(dto.token, dto.password);
    return { message: 'Mot de passe réinitialisé avec succès' };
  }
}
