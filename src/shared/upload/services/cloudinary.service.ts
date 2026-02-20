import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Readable } from 'stream';
import {
  UploadOptions,
  UploadResult,
  DeleteOptions,
  DeleteResult,
  BulkDeleteResult,
  FileValidation,
  UrlOptions,
  CloudinaryResourceType,
  UploadFolder,
  CloudinaryTransformation,
  TransformationPreset,
} from '../interfaces';

// Cloudinary types
interface CloudinaryUploadResult {
  public_id: string;
  secure_url: string;
  original_filename?: string;
  format: string;
  resource_type: string;
  bytes: number;
  width?: number;
  height?: number;
  duration?: number;
  created_at: string;
  folder?: string;
  asset_id: string;
  version_id?: number;
  etag: string;
  placeholder?: string;
  tags?: string[];
}

// Multer file interface
interface UploadedFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

// Dynamic import for cloudinary
let cloudinary: any;

/**
 * Cloudinary Service
 * Centralized service for all file upload operations
 */
@Injectable()
export class CloudinaryService implements OnModuleInit {
  private readonly logger = new Logger(CloudinaryService.name);
  private readonly baseFolder: string;
  private readonly maxImageSize: number;
  private readonly maxVideoSize: number;
  private readonly maxDocumentSize: number;
  private readonly allowedImageTypes: string[];
  private readonly allowedVideoTypes: string[];
  private readonly allowedDocumentTypes: string[];

  /**
   * Predefined transformation presets for common use cases
   */
  readonly presets: Record<string, TransformationPreset> = {
    thumbnail: {
      name: 'thumbnail',
      transformation: {
        width: 150,
        height: 150,
        crop: 'fill',
        gravity: 'face',
        quality: 'auto',
        fetchFormat: 'auto',
      },
    },
    avatar: {
      name: 'avatar',
      transformation: {
        width: 200,
        height: 200,
        crop: 'fill',
        gravity: 'face',
        quality: 'auto',
        fetchFormat: 'auto',
        radius: 'max',
      },
    },
    card: {
      name: 'card',
      transformation: {
        width: 400,
        height: 300,
        crop: 'fill',
        quality: 'auto',
        fetchFormat: 'auto',
      },
    },
    banner: {
      name: 'banner',
      transformation: {
        width: 1200,
        height: 400,
        crop: 'fill',
        quality: 'auto:good',
        fetchFormat: 'auto',
      },
    },
    fullSize: {
      name: 'fullSize',
      transformation: {
        quality: 'auto:best',
        fetchFormat: 'auto',
      },
    },
    optimized: {
      name: 'optimized',
      transformation: {
        quality: 'auto',
        fetchFormat: 'auto',
      },
    },
  };

  constructor(private readonly configService: ConfigService) {
    // Load configuration
    this.baseFolder = this.configService.get<string>(
      'cloudinary.baseFolder',
      'polyclinique-dukire-tubane',
    );
    this.maxImageSize = this.configService.get<number>(
      'cloudinary.maxImageSize',
      10485760,
    );
    this.maxVideoSize = this.configService.get<number>(
      'cloudinary.maxVideoSize',
      104857600,
    );
    this.maxDocumentSize = this.configService.get<number>(
      'cloudinary.maxDocumentSize',
      20971520,
    );
    this.allowedImageTypes = this.configService.get<string[]>(
      'cloudinary.allowedImageTypes',
      ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    );
    this.allowedVideoTypes = this.configService.get<string[]>(
      'cloudinary.allowedVideoTypes',
      ['video/mp4', 'video/webm'],
    );
    this.allowedDocumentTypes = this.configService.get<string[]>(
      'cloudinary.allowedDocumentTypes',
      ['application/pdf'],
    );
  }

  /**
   * Initialize Cloudinary on module startup
   */
  async onModuleInit() {
    // Dynamically import cloudinary
    try {
      const cloudinaryModule = await import('cloudinary');
      cloudinary = cloudinaryModule.v2;
    } catch (error) {
      this.logger.error('Failed to load cloudinary module');
      return;
    }

    const cloudName = this.configService.get<string>('cloudinary.cloudName');
    const apiKey = this.configService.get<string>('cloudinary.apiKey');
    const apiSecret = this.configService.get<string>('cloudinary.apiSecret');

    if (!cloudName || !apiKey || !apiSecret) {
      this.logger.warn(
        'Cloudinary credentials not configured. File uploads will not work.',
      );
      return;
    }

    // Configure Cloudinary SDK
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });

    this.logger.log(`Cloudinary configured for cloud: ${cloudName}`);

    // Ensure base folder exists
    try {
      await this.ensureBaseFolder();
    } catch (error) {
      this.logger.warn(
        `Could not verify base folder: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Ensure the base project folder exists in Cloudinary
   */
  private async ensureBaseFolder(): Promise<void> {
    if (!cloudinary) return;
    
    try {
      await cloudinary.api.create_folder(this.baseFolder);
      this.logger.log(`Base folder "${this.baseFolder}" created or verified`);
    } catch (error: unknown) {
      // Folder might already exist, which is fine
      if (
        error instanceof Error &&
        !error.message.includes('already exists')
      ) {
        throw error;
      }
    }
  }

  /**
   * Get full folder path within the base folder
   */
  private getFullFolderPath(folder?: UploadFolder | string): string {
    if (!folder) return this.baseFolder;
    return `${this.baseFolder}/${folder}`;
  }

  /**
   * Validate file before upload
   */
  validateFile(
    file: UploadedFile,
    resourceType?: CloudinaryResourceType,
  ): FileValidation {
    const mimeType = file.mimetype;
    const size = file.size;

    // Determine resource type from mime type if not specified
    let detectedType: CloudinaryResourceType = 'raw';
    let maxSize = this.maxDocumentSize;

    if (this.allowedImageTypes.includes(mimeType)) {
      detectedType = 'image';
      maxSize = this.maxImageSize;
    } else if (this.allowedVideoTypes.includes(mimeType)) {
      detectedType = 'video';
      maxSize = this.maxVideoSize;
    } else if (this.allowedDocumentTypes.includes(mimeType)) {
      detectedType = 'raw';
      maxSize = this.maxDocumentSize;
    } else {
      return {
        valid: false,
        error: `File type "${mimeType}" is not allowed`,
      };
    }

    // Validate against specified resource type if provided
    if (resourceType && resourceType !== 'auto' && resourceType !== detectedType) {
      return {
        valid: false,
        error: `File type "${mimeType}" does not match requested resource type "${resourceType}"`,
        resourceType: detectedType,
      };
    }

    // Validate size
    if (size > maxSize) {
      const maxSizeMB = Math.round(maxSize / (1024 * 1024));
      return {
        valid: false,
        error: `File size exceeds maximum allowed size of ${maxSizeMB}MB for ${detectedType}`,
        resourceType: detectedType,
      };
    }

    return {
      valid: true,
      resourceType: detectedType,
    };
  }

  /**
   * Upload a single file from buffer
   */
  async uploadFile(
    file: UploadedFile,
    options: UploadOptions = {},
  ): Promise<UploadResult> {
    if (!cloudinary) {
      throw new InternalServerErrorException('Cloudinary not configured');
    }

    // Validate file
    const validation = this.validateFile(file, options.resourceType);
    if (!validation.valid) {
      throw new BadRequestException(validation.error);
    }

    const resourceType = options.resourceType || validation.resourceType || 'auto';
    const folder = this.getFullFolderPath(options.folder);

    try {
      const result = await new Promise<CloudinaryUploadResult>((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder,
            resource_type: resourceType,
            public_id: options.publicId,
            tags: options.tags,
            overwrite: options.overwrite ?? false,
            context: options.context,
            access_mode: options.accessMode || 'public',
            transformation: options.transformation
              ? this.buildTransformation(options.transformation)
              : undefined,
          },
          (error: any, result: CloudinaryUploadResult | undefined) => {
            if (error || !result) {
              reject(error || new Error('Upload failed'));
            } else {
              resolve(result);
            }
          },
        );

        // Create readable stream from buffer and pipe to upload
        const readableStream = new Readable();
        readableStream.push(file.buffer);
        readableStream.push(null);
        readableStream.pipe(uploadStream);
      });

      return this.mapUploadResult(result, file.originalname);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Upload failed: ${errorMessage}`);
      throw new InternalServerErrorException(`File upload failed: ${errorMessage}`);
    }
  }

  /**
   * Upload a file from URL
   */
  async uploadFromUrl(
    url: string,
    options: UploadOptions = {},
  ): Promise<UploadResult> {
    if (!cloudinary) {
      throw new InternalServerErrorException('Cloudinary not configured');
    }

    const folder = this.getFullFolderPath(options.folder);
    const resourceType = options.resourceType || 'auto';

    try {
      const result = await cloudinary.uploader.upload(url, {
        folder,
        resource_type: resourceType,
        public_id: options.publicId,
        tags: options.tags,
        overwrite: options.overwrite ?? false,
        context: options.context,
        access_mode: options.accessMode || 'public',
        transformation: options.transformation
          ? this.buildTransformation(options.transformation)
          : undefined,
      });

      return this.mapUploadResult(result);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Upload from URL failed: ${errorMessage}`);
      throw new InternalServerErrorException(`Upload from URL failed: ${errorMessage}`);
    }
  }

  /**
   * Upload multiple files
   */
  async uploadMultiple(
    files: UploadedFile[],
    options: UploadOptions = {},
  ): Promise<{ successful: UploadResult[]; failed: { filename: string; error: string }[] }> {
    const successful: UploadResult[] = [];
    const failed: { filename: string; error: string }[] = [];

    await Promise.all(
      files.map(async (file) => {
        try {
          const result = await this.uploadFile(file, options);
          successful.push(result);
        } catch (error: unknown) {
          const errorMessage = error instanceof Error ? error.message : 'Upload failed';
          failed.push({
            filename: file.originalname,
            error: errorMessage,
          });
        }
      }),
    );

    return { successful, failed };
  }

  /**
   * Upload a file with a specific preset transformation
   */
  async uploadWithPreset(
    file: UploadedFile,
    presetName: keyof typeof this.presets,
    options: UploadOptions = {},
  ): Promise<UploadResult> {
    const preset = this.presets[presetName as string];
    if (!preset) {
      throw new BadRequestException(`Invalid preset: ${presetName}`);
    }

    return this.uploadFile(file, {
      ...options,
      transformation: {
        ...preset.transformation,
        ...options.transformation,
      },
    });
  }

  /**
   * Delete a file by public ID
   */
  async deleteFile(
    publicId: string,
    options: DeleteOptions = {},
  ): Promise<DeleteResult> {
    if (!cloudinary) {
      throw new InternalServerErrorException('Cloudinary not configured');
    }

    try {
      const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: options.resourceType || 'image',
        invalidate: options.invalidate ?? true,
      });

      return {
        publicId,
        result: result.result === 'ok' ? 'ok' : 'not found',
      };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Delete failed for ${publicId}: ${errorMessage}`);
      throw new InternalServerErrorException(`Delete failed: ${errorMessage}`);
    }
  }

  /**
   * Delete multiple files
   */
  async deleteMultiple(
    publicIds: string[],
    options: DeleteOptions = {},
  ): Promise<BulkDeleteResult> {
    if (!cloudinary) {
      throw new InternalServerErrorException('Cloudinary not configured');
    }

    try {
      const result = await cloudinary.api.delete_resources(publicIds, {
        resource_type: options.resourceType || 'image',
        invalidate: options.invalidate ?? true,
      });

      return {
        deleted: result.deleted,
        partial: result.partial,
      };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Bulk delete failed: ${errorMessage}`);
      throw new InternalServerErrorException(`Bulk delete failed: ${errorMessage}`);
    }
  }

  /**
   * Delete all files in a folder
   */
  async deleteFolder(folder: UploadFolder | string): Promise<void> {
    if (!cloudinary) {
      throw new InternalServerErrorException('Cloudinary not configured');
    }

    const fullPath = this.getFullFolderPath(folder);

    try {
      await cloudinary.api.delete_resources_by_prefix(fullPath);
      await cloudinary.api.delete_folder(fullPath);
      this.logger.log(`Deleted folder: ${fullPath}`);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Delete folder failed: ${errorMessage}`);
      throw new InternalServerErrorException(`Delete folder failed: ${errorMessage}`);
    }
  }

  /**
   * Generate URL with transformations
   */
  generateUrl(publicId: string, options: UrlOptions = {}): string {
    if (!cloudinary) {
      throw new InternalServerErrorException('Cloudinary not configured');
    }

    const transformation = options.transformation
      ? this.buildTransformation(options.transformation)
      : undefined;

    return cloudinary.url(publicId, {
      resource_type: options.resourceType || 'image',
      secure: options.secure ?? true,
      format: options.format,
      transformation,
    });
  }

  /**
   * Generate URL with preset transformation
   */
  generateUrlWithPreset(
    publicId: string,
    presetName: keyof typeof this.presets,
    options: UrlOptions = {},
  ): string {
    const preset = this.presets[presetName as string];
    if (!preset) {
      throw new BadRequestException(`Invalid preset: ${presetName}`);
    }

    return this.generateUrl(publicId, {
      ...options,
      transformation: {
        ...preset.transformation,
        ...options.transformation,
      },
    });
  }

  /**
   * Get resource details
   */
  async getResourceDetails(
    publicId: string,
    resourceType: CloudinaryResourceType = 'image',
  ): Promise<UploadResult | null> {
    if (!cloudinary) {
      throw new InternalServerErrorException('Cloudinary not configured');
    }

    try {
      const result = await cloudinary.api.resource(publicId, {
        resource_type: resourceType,
      });

      return this.mapUploadResult(result);
    } catch (error: unknown) {
      if (error instanceof Error && error.message.includes('not found')) {
        return null;
      }
      throw error;
    }
  }

  /**
   * List resources in a folder
   */
  async listResources(
    folder?: UploadFolder | string,
    options: {
      resourceType?: CloudinaryResourceType;
      maxResults?: number;
      nextCursor?: string;
    } = {},
  ): Promise<{
    resources: UploadResult[];
    nextCursor?: string;
    totalCount: number;
  }> {
    if (!cloudinary) {
      throw new InternalServerErrorException('Cloudinary not configured');
    }

    const fullPath = this.getFullFolderPath(folder);

    try {
      const result = await cloudinary.api.resources({
        type: 'upload',
        prefix: fullPath,
        resource_type: options.resourceType || 'image',
        max_results: options.maxResults || 50,
        next_cursor: options.nextCursor,
      });

      return {
        resources: result.resources.map((r: CloudinaryUploadResult) =>
          this.mapUploadResult(r),
        ),
        nextCursor: result.next_cursor,
        totalCount: result.total_count,
      };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`List resources failed: ${errorMessage}`);
      throw new InternalServerErrorException(`List resources failed: ${errorMessage}`);
    }
  }

  /**
   * Search resources by tags or other criteria
   */
  async searchResources(
    expression: string,
    options: {
      maxResults?: number;
      nextCursor?: string;
      sortBy?: { field: string; direction: 'asc' | 'desc' }[];
    } = {},
  ): Promise<{
    resources: UploadResult[];
    nextCursor?: string;
    totalCount: number;
  }> {
    if (!cloudinary) {
      throw new InternalServerErrorException('Cloudinary not configured');
    }

    try {
      let search = cloudinary.search
        .expression(expression)
        .max_results(options.maxResults || 50);

      if (options.sortBy) {
        options.sortBy.forEach(({ field, direction }) => {
          search = search.sort_by(field, direction);
        });
      }

      if (options.nextCursor) {
        search = search.next_cursor(options.nextCursor);
      }

      const result = await search.execute();

      return {
        resources: result.resources.map((r: CloudinaryUploadResult) =>
          this.mapUploadResult(r),
        ),
        nextCursor: result.next_cursor,
        totalCount: result.total_count,
      };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Search resources failed: ${errorMessage}`);
      throw new InternalServerErrorException(`Search resources failed: ${errorMessage}`);
    }
  }

  /**
   * Build Cloudinary transformation array from options
   */
  private buildTransformation(options: CloudinaryTransformation): object[] {
    const transformation: Record<string, unknown> = {};

    if (options.width) transformation.width = options.width;
    if (options.height) transformation.height = options.height;
    if (options.crop) transformation.crop = options.crop;
    if (options.gravity) transformation.gravity = options.gravity;
    if (options.quality) transformation.quality = options.quality;
    if (options.format) transformation.format = options.format;
    if (options.fetchFormat) transformation.fetch_format = options.fetchFormat;
    if (options.effect) transformation.effect = options.effect;
    if (options.background) transformation.background = options.background;
    if (options.radius) transformation.radius = options.radius;
    if (options.angle) transformation.angle = options.angle;
    if (options.border) transformation.border = options.border;

    return [transformation];
  }

  /**
   * Map Cloudinary response to UploadResult
   */
  private mapUploadResult(
    result: CloudinaryUploadResult,
    originalFilename?: string,
  ): UploadResult {
    return {
      publicId: result.public_id,
      url: result.secure_url,
      secureUrl: result.secure_url,
      originalFilename: originalFilename || result.original_filename || '',
      format: result.format,
      resourceType: result.resource_type as CloudinaryResourceType,
      bytes: result.bytes,
      width: result.width,
      height: result.height,
      duration: result.duration,
      createdAt: new Date(result.created_at),
      folder: result.folder || '',
      assetId: result.asset_id,
      versionId: result.version_id?.toString() || '',
      etag: result.etag,
      placeholder: result.placeholder,
      tags: result.tags,
    };
  }

  /**
   * Get available folders
   */
  async getFolders(): Promise<{ name: string; path: string }[]> {
    if (!cloudinary) {
      return [];
    }

    try {
      const result = await cloudinary.api.sub_folders(this.baseFolder);
      return result.folders.map((f: { name: string; path: string }) => ({
        name: f.name,
        path: f.path,
      }));
    } catch (error: unknown) {
      // If base folder doesn't exist, return empty array
      return [];
    }
  }

  /**
   * Create a subfolder
   */
  async createFolder(folder: UploadFolder | string): Promise<void> {
    if (!cloudinary) {
      throw new InternalServerErrorException('Cloudinary not configured');
    }

    const fullPath = this.getFullFolderPath(folder);
    try {
      await cloudinary.api.create_folder(fullPath);
      this.logger.log(`Created folder: ${fullPath}`);
    } catch (error: unknown) {
      // Folder might already exist
      if (error instanceof Error && !error.message.includes('already exists')) {
        throw error;
      }
    }
  }

  /**
   * Get the base folder path
   */
  getBaseFolder(): string {
    return this.baseFolder;
  }

  /**
   * Extract public ID from Cloudinary URL
   */
  extractPublicIdFromUrl(url: string): string | null {
    try {
      const regex = /\/v\d+\/(.+)\.\w+$/;
      const match = url.match(regex);
      return match ? match[1] : null;
    } catch {
      return null;
    }
  }
}
