import { registerAs } from '@nestjs/config';

export default registerAs('cloudinary', () => ({
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  apiSecret: process.env.CLOUDINARY_API_SECRET,
  // Project-specific folder for organization
  baseFolder: process.env.CLOUDINARY_BASE_FOLDER || 'polyclinique-dukire-tubane',
  // Upload limits
  maxImageSize: parseInt(process.env.CLOUDINARY_MAX_IMAGE_SIZE || '10485760', 10), // 10MB
  maxVideoSize: parseInt(process.env.CLOUDINARY_MAX_VIDEO_SIZE || '104857600', 10), // 100MB
  maxDocumentSize: parseInt(process.env.CLOUDINARY_MAX_DOCUMENT_SIZE || '20971520', 10), // 20MB
  // Allowed file types
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
  allowedVideoTypes: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'],
  allowedDocumentTypes: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
  ],
}));
