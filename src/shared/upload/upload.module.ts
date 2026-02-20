import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import * as multer from 'multer';
import { CloudinaryService } from './services';
import { UploadController } from './controllers';
import cloudinaryConfig from '@config/cloudinary.config';

/**
 * Upload Module
 * Global module for file uploads using Cloudinary
 *
 * Features:
 * - Centralized file upload service
 * - Support for images, videos, and documents
 * - Automatic folder organization
 * - Transformation presets
 * - URL generation with transformations
 */
@Global()
@Module({
  imports: [
    // Load Cloudinary configuration
    ConfigModule.forFeature(cloudinaryConfig),
    // Configure Multer to use memory storage
    // Files are temporarily stored in memory before being uploaded to Cloudinary
    MulterModule.register({
      storage: multer.memoryStorage(),
      limits: {
        fileSize: 100 * 1024 * 1024, // 100MB max (will be further validated per type in service)
        files: 10, // Max 10 files per request
      },
      fileFilter: (req: any, file: any, callback: any) => {
        // Allowed MIME types
        const allowedMimeTypes = [
          // Images
          'image/jpeg',
          'image/png',
          'image/gif',
          'image/webp',
          'image/svg+xml',
          // Videos
          'video/mp4',
          'video/webm',
          'video/quicktime',
          'video/x-msvideo',
          // Documents
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'text/plain',
        ];

        if (allowedMimeTypes.includes(file.mimetype)) {
          callback(null, true);
        } else {
          callback(new Error(`File type ${file.mimetype} is not allowed`), false);
        }
      },
    }),
  ],
  controllers: [UploadController],
  providers: [CloudinaryService],
  exports: [CloudinaryService],
})
export class UploadModule {}
