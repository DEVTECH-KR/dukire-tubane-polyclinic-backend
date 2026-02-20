import { registerAs } from '@nestjs/config';

/**
 * JWT Configuration
 * SECURITY: In production, JWT_SECRET must be set via environment variable
 */
export default registerAs('jwt', () => {
  const secret = process.env.JWT_SECRET;
  const nodeEnv = process.env.NODE_ENV || 'development';
  
  // In production, require a strong JWT secret
  if (nodeEnv === 'production' && !secret) {
    throw new Error('CRITICAL: JWT_SECRET environment variable must be set in production');
  }
  
  if (nodeEnv === 'production' && secret && secret.length < 32) {
    throw new Error('CRITICAL: JWT_SECRET must be at least 32 characters in production');
  }
  
  return {
    secret: secret || 'dev-only-jwt-secret-do-not-use-in-production-32chars',
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
    algorithm: 'HS256' as const,
  };
});
