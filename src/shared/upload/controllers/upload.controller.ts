import {
  Controller,
  Post,
  Delete,
  Get,
  Body,
  Param,
  Query,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
  UseGuards,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { CloudinaryService } from '../services';
import {
  UploadOptionsDto,
  UploadResponseDto,
  MultipleUploadResponseDto,
  DeleteFileDto,
  BulkDeleteDto,
  DeleteResponseDto,
  GenerateUrlDto,
  GeneratedUrlDto,
} from '../dto';
import { UploadFolder, CloudinaryResourceType } from '../interfaces';
import { Permissions } from '@common/decorators';
import { Permission } from '@shared/enums';
import { JwtAuthGuard, PermissionsGuard } from '@common/guards';

@ApiTags('Uploads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin/uploads')
export class UploadController {
  constructor(private readonly cloudinaryService: CloudinaryService) {}

  /**
   * Upload a single image
   * Allows users with gallery.create OR settings.edit permission
   */
  @Post('image')
  @Permissions(Permission.GALLERY_CREATE, Permission.SETTINGS_EDIT)
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload a single image' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Image file to upload',
        },
        folder: {
          type: 'string',
          enum: Object.values(UploadFolder),
          description: 'Folder to upload to',
        },
        tags: {
          type: 'string',
          description: 'Comma-separated tags',
        },
      },
      required: ['file'],
    },
  })
  @ApiResponse({ status: 201, type: UploadResponseDto })
  async uploadImage(
    @UploadedFile() file: any,
    @Body() options: UploadOptionsDto,
  ): Promise<UploadResponseDto> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const result = await this.cloudinaryService.uploadFile(file, {
      ...options,
      resourceType: 'image',
    });

    return {
      publicId: result.publicId,
      url: result.url,
      originalFilename: result.originalFilename,
      format: result.format,
      resourceType: result.resourceType,
      bytes: result.bytes,
      width: result.width,
      height: result.height,
      createdAt: result.createdAt,
      folder: result.folder,
    };
  }

  /**
   * Upload multiple images
   */
  @Post('images')
  @Permissions(Permission.GALLERY_CREATE)
  @UseInterceptors(FilesInterceptor('files', 10)) // Max 10 files
  @ApiOperation({ summary: 'Upload multiple images (max 10)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
          description: 'Image files to upload',
        },
        folder: {
          type: 'string',
          enum: Object.values(UploadFolder),
        },
        tags: {
          type: 'string',
        },
      },
      required: ['files'],
    },
  })
  @ApiResponse({ status: 201, type: MultipleUploadResponseDto })
  async uploadMultipleImages(
    @UploadedFiles() files: any[],
    @Body() options: UploadOptionsDto,
  ): Promise<MultipleUploadResponseDto> {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files uploaded');
    }

    const { successful, failed } = await this.cloudinaryService.uploadMultiple(
      files,
      { ...options, resourceType: 'image' },
    );

    return {
      successful: successful.map((r) => ({
        publicId: r.publicId,
        url: r.url,
        originalFilename: r.originalFilename,
        format: r.format,
        resourceType: r.resourceType,
        bytes: r.bytes,
        width: r.width,
        height: r.height,
        createdAt: r.createdAt,
        folder: r.folder,
      })),
      failed,
      total: files.length,
      successCount: successful.length,
      failedCount: failed.length,
    };
  }

  /**
   * Upload a video
   */
  @Post('video')
  @Permissions(Permission.GALLERY_CREATE)
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload a video' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Video file to upload',
        },
        folder: {
          type: 'string',
          enum: Object.values(UploadFolder),
        },
        tags: {
          type: 'string',
        },
      },
      required: ['file'],
    },
  })
  @ApiResponse({ status: 201, type: UploadResponseDto })
  async uploadVideo(
    @UploadedFile() file: any,
    @Body() options: UploadOptionsDto,
  ): Promise<UploadResponseDto> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const result = await this.cloudinaryService.uploadFile(file, {
      ...options,
      resourceType: 'video',
    });

    return {
      publicId: result.publicId,
      url: result.url,
      originalFilename: result.originalFilename,
      format: result.format,
      resourceType: result.resourceType,
      bytes: result.bytes,
      width: result.width,
      height: result.height,
      duration: result.duration,
      createdAt: result.createdAt,
      folder: result.folder,
    };
  }

  /**
   * Upload a document (PDF, DOC, etc.)
   */
  @Post('document')
  @Permissions(Permission.NEWS_CREATE)
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload a document (PDF, DOC, XLS, etc.)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Document file to upload',
        },
        folder: {
          type: 'string',
          enum: Object.values(UploadFolder),
        },
        tags: {
          type: 'string',
        },
      },
      required: ['file'],
    },
  })
  @ApiResponse({ status: 201, type: UploadResponseDto })
  async uploadDocument(
    @UploadedFile() file: any,
    @Body() options: UploadOptionsDto,
  ): Promise<UploadResponseDto> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const result = await this.cloudinaryService.uploadFile(file, {
      ...options,
      resourceType: 'raw',
      folder: options.folder || UploadFolder.DOCUMENTS,
    });

    return {
      publicId: result.publicId,
      url: result.url,
      originalFilename: result.originalFilename,
      format: result.format,
      resourceType: result.resourceType,
      bytes: result.bytes,
      createdAt: result.createdAt,
      folder: result.folder,
    };
  }

  /**
   * Upload any file (auto-detect type)
   */
  @Post('file')
  @Permissions(Permission.GALLERY_CREATE)
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload any supported file (auto-detect type)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        folder: {
          type: 'string',
          enum: Object.values(UploadFolder),
        },
        tags: {
          type: 'string',
        },
      },
      required: ['file'],
    },
  })
  @ApiResponse({ status: 201, type: UploadResponseDto })
  async uploadFile(
    @UploadedFile() file: any,
    @Body() options: UploadOptionsDto,
  ): Promise<UploadResponseDto> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const result = await this.cloudinaryService.uploadFile(file, {
      ...options,
      resourceType: 'auto',
    });

    return {
      publicId: result.publicId,
      url: result.url,
      originalFilename: result.originalFilename,
      format: result.format,
      resourceType: result.resourceType,
      bytes: result.bytes,
      width: result.width,
      height: result.height,
      duration: result.duration,
      createdAt: result.createdAt,
      folder: result.folder,
    };
  }

  /**
   * Upload avatar with automatic cropping
   * Any authenticated user can upload their own avatar
   */
  @Post('avatar')
  @Permissions(Permission.DASHBOARD_VIEW) // Any authenticated user with basic permission
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload user avatar with automatic face-centered cropping' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        userId: {
          type: 'string',
          description: 'User ID for naming the avatar',
        },
      },
      required: ['file'],
    },
  })
  @ApiResponse({ status: 201, type: UploadResponseDto })
  async uploadAvatar(
    @UploadedFile() file: any,
    @Body('userId') userId?: string,
  ): Promise<UploadResponseDto> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const result = await this.cloudinaryService.uploadWithPreset(file, 'avatar', {
      folder: UploadFolder.AVATARS,
      publicId: userId ? `avatar-${userId}` : undefined,
      overwrite: true,
    });

    return {
      publicId: result.publicId,
      url: result.url,
      originalFilename: result.originalFilename,
      format: result.format,
      resourceType: result.resourceType,
      bytes: result.bytes,
      width: result.width,
      height: result.height,
      createdAt: result.createdAt,
      folder: result.folder,
    };
  }

  /**
   * Delete a single file
   */
  @Delete()
  @Permissions(Permission.GALLERY_DELETE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a file by public ID' })
  @ApiResponse({ status: 200, type: DeleteResponseDto })
  async deleteFile(@Body() dto: DeleteFileDto): Promise<DeleteResponseDto> {
    return this.cloudinaryService.deleteFile(dto.publicId, {
      resourceType: dto.resourceType,
    });
  }

  /**
   * Delete multiple files
   */
  @Delete('bulk')
  @Permissions(Permission.GALLERY_DELETE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete multiple files' })
  async deleteMultiple(@Body() dto: BulkDeleteDto): Promise<{ deleted: Record<string, string>; partial: boolean }> {
    return this.cloudinaryService.deleteMultiple(dto.publicIds, {
      resourceType: dto.resourceType,
    });
  }

  /**
   * Generate URL with transformations
   */
  @Post('url')
  @Permissions(Permission.DASHBOARD_VIEW) // Any authenticated user
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate URL with transformations' })
  @ApiResponse({ status: 200, type: GeneratedUrlDto })
  async generateUrl(@Body() dto: GenerateUrlDto): Promise<GeneratedUrlDto> {
    const transformation = {
      width: dto.width,
      height: dto.height,
      crop: dto.crop,
      quality: dto.quality as 'auto' | undefined,
      format: dto.format as 'jpg' | 'png' | 'webp' | undefined,
    };

    const url = this.cloudinaryService.generateUrl(dto.publicId, {
      resourceType: dto.resourceType,
      transformation,
    });

    return {
      url,
      publicId: dto.publicId,
      transformation,
    };
  }

  /**
   * List available folders
   */
  @Get('folders')
  @Permissions(Permission.DASHBOARD_VIEW)
  @ApiOperation({ summary: 'List available folders in Cloudinary' })
  async listFolders(): Promise<{ name: string; path: string }[]> {
    return this.cloudinaryService.getFolders();
  }

  /**
   * List resources in a folder
   */
  @Get('resources')
  @Permissions(Permission.DASHBOARD_VIEW)
  @ApiOperation({ summary: 'List resources in a folder' })
  async listResources(
    @Query('folder') folder?: string,
    @Query('resourceType') resourceType?: CloudinaryResourceType,
    @Query('maxResults') maxResults?: number,
    @Query('nextCursor') nextCursor?: string,
  ): Promise<{
    resources: UploadResponseDto[];
    nextCursor?: string;
    totalCount: number;
  }> {
    const result = await this.cloudinaryService.listResources(folder, {
      resourceType,
      maxResults,
      nextCursor,
    });

    return {
      resources: result.resources.map((r) => ({
        publicId: r.publicId,
        url: r.url,
        originalFilename: r.originalFilename,
        format: r.format,
        resourceType: r.resourceType,
        bytes: r.bytes,
        width: r.width,
        height: r.height,
        duration: r.duration,
        createdAt: r.createdAt,
        folder: r.folder,
      })),
      nextCursor: result.nextCursor,
      totalCount: result.totalCount,
    };
  }

  /**
   * Get resource details
   */
  @Get('resource/:publicId')
  @Permissions(Permission.DASHBOARD_VIEW)
  @ApiOperation({ summary: 'Get details of a specific resource' })
  async getResource(
    @Param('publicId') publicId: string,
    @Query('resourceType') resourceType?: CloudinaryResourceType,
  ): Promise<UploadResponseDto | null> {
    const result = await this.cloudinaryService.getResourceDetails(
      publicId,
      resourceType,
    );

    if (!result) return null;

    return {
      publicId: result.publicId,
      url: result.url,
      originalFilename: result.originalFilename,
      format: result.format,
      resourceType: result.resourceType,
      bytes: result.bytes,
      width: result.width,
      height: result.height,
      duration: result.duration,
      createdAt: result.createdAt,
      folder: result.folder,
    };
  }
}
