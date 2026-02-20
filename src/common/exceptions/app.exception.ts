import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from '../constants/error-codes';

/**
 * Application Exception
 * Custom exception that includes an error code for frontend translation
 */
export class AppException extends HttpException {
  constructor(
    public readonly errorCode: ErrorCode,
    public readonly params?: Record<string, unknown>,
    statusCode: HttpStatus = HttpStatus.BAD_REQUEST,
  ) {
    super(
      {
        statusCode,
        errorCode,
        params,
        timestamp: new Date().toISOString(),
      },
      statusCode,
    );
  }
}

/**
 * Factory functions for common exceptions
 */
export const AppExceptions = {
  // Authentication
  invalidCredentials: (remainingAttempts?: number) => 
    new AppException(
      'AUTH_INVALID_CREDENTIALS', 
      remainingAttempts !== undefined ? { remainingAttempts } : undefined, 
      HttpStatus.UNAUTHORIZED
    ),
  
  tokenExpired: () => 
    new AppException('AUTH_TOKEN_EXPIRED', undefined, HttpStatus.UNAUTHORIZED),
  
  tokenInvalid: () => 
    new AppException('AUTH_TOKEN_INVALID', undefined, HttpStatus.UNAUTHORIZED),
  
  unauthorized: () => 
    new AppException('AUTH_UNAUTHORIZED', undefined, HttpStatus.UNAUTHORIZED),
  
  forbidden: () => 
    new AppException('AUTH_FORBIDDEN', undefined, HttpStatus.FORBIDDEN),
  
  accountLocked: (lockoutMinutes?: number) => 
    new AppException(
      'AUTH_ACCOUNT_LOCKED', 
      lockoutMinutes !== undefined ? { lockoutMinutes } : undefined, 
      HttpStatus.FORBIDDEN
    ),
  
  accountDisabled: () => 
    new AppException('AUTH_ACCOUNT_DISABLED', undefined, HttpStatus.FORBIDDEN),
  
  // 2FA
  twoFactorRequired: () => 
    new AppException('AUTH_2FA_REQUIRED', undefined, HttpStatus.UNAUTHORIZED),
  
  twoFactorInvalidCode: () => 
    new AppException('AUTH_2FA_INVALID_CODE', undefined, HttpStatus.UNAUTHORIZED),
  
  twoFactorNotEnabled: () => 
    new AppException('AUTH_2FA_NOT_ENABLED', undefined, HttpStatus.BAD_REQUEST),
  
  // Password
  invalidPassword: () => 
    new AppException('AUTH_INVALID_PASSWORD', undefined, HttpStatus.BAD_REQUEST),
  
  passwordMismatch: () => 
    new AppException('AUTH_PASSWORD_MISMATCH', undefined, HttpStatus.BAD_REQUEST),
  
  passwordResetExpired: () => 
    new AppException('AUTH_PASSWORD_RESET_EXPIRED', undefined, HttpStatus.BAD_REQUEST),
  
  passwordResetInvalid: () => 
    new AppException('AUTH_PASSWORD_RESET_INVALID', undefined, HttpStatus.BAD_REQUEST),
  
  tooManyPasswordResetRequests: (retryAfterMinutes?: number) => 
    new AppException(
      'AUTH_TOO_MANY_PASSWORD_RESET_REQUESTS', 
      retryAfterMinutes !== undefined ? { retryAfterMinutes } : undefined, 
      HttpStatus.TOO_MANY_REQUESTS
    ),
  
  // User
  userNotFound: (userId?: string) => 
    new AppException('USER_NOT_FOUND', userId ? { userId } : undefined, HttpStatus.NOT_FOUND),
  
  userAlreadyExists: (email?: string) => 
    new AppException('USER_ALREADY_EXISTS', email ? { email } : undefined, HttpStatus.CONFLICT),
  
  emailTaken: (email?: string) => 
    new AppException('USER_EMAIL_TAKEN', email ? { email } : undefined, HttpStatus.CONFLICT),
  
  // Resources
  notFound: (resource: string, id?: string) => 
    new AppException('RESOURCE_NOT_FOUND', { resource, id }, HttpStatus.NOT_FOUND),
  
  alreadyExists: (resource: string) => 
    new AppException('USER_ALREADY_EXISTS', { resource }, HttpStatus.CONFLICT),
  
  // Validation
  validationFailed: (errors?: unknown) => 
    new AppException('VALIDATION_FAILED', errors ? { errors } : undefined, HttpStatus.BAD_REQUEST),
  
  // Rate limiting
  tooManyRequests: (retryAfter?: number) => 
    new AppException('TOO_MANY_REQUESTS', retryAfter ? { retryAfter } : undefined, HttpStatus.TOO_MANY_REQUESTS),
  
  tooManyAttempts: () => 
    new AppException('TOO_MANY_ATTEMPTS', { message: 'Trop de tentatives. Veuillez réessayer plus tard.' }, HttpStatus.TOO_MANY_REQUESTS),
  
  // Server
  internalError: () => 
    new AppException('INTERNAL_SERVER_ERROR', undefined, HttpStatus.INTERNAL_SERVER_ERROR),
};
