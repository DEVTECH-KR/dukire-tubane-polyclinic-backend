import { registerAs } from '@nestjs/config';

/**
 * Application Configuration
 * SECURITY: Critical secrets must be set via environment variables in production
 */
export default registerAs('app', () => {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const encryptionKey = process.env.ENCRYPTION_KEY;
  
  // In production, require encryption key for 2FA secrets
  if (nodeEnv === 'production' && !encryptionKey) {
    throw new Error('CRITICAL: ENCRYPTION_KEY environment variable must be set in production');
  }
  
  if (nodeEnv === 'production' && encryptionKey && encryptionKey.length < 32) {
    throw new Error('CRITICAL: ENCRYPTION_KEY must be at least 32 characters in production');
  }
  
  return {
    nodeEnv,
    port: parseInt(process.env.PORT || '3000', 10),
    apiPrefix: process.env.API_PREFIX || 'api',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    encryptionKey: encryptionKey || 'dev-only-encryption-key-32chars!',
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '5242880', 10), // 5MB
    uploadPath: process.env.UPLOAD_PATH || './uploads',
  };
});
