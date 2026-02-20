/**
 * Upload interfaces for Cloudinary integration
 */

/**
 * Resource types supported by Cloudinary
 */
export type CloudinaryResourceType = 'image' | 'video' | 'raw' | 'auto';

/**
 * Upload folders for organization in Cloudinary
 */
export enum UploadFolder {
  AVATARS = 'avatars',
  DOCTORS = 'doctors',
  GALLERY = 'gallery',
  NEWS = 'news',
  PARTNERS = 'partners',
  SERVICES = 'services',
  DEPARTMENTS = 'departments',
  TESTIMONIALS = 'testimonials',
  DOCUMENTS = 'documents',
  MISC = 'misc',
}

/**
 * Options for uploading files
 */
export interface UploadOptions {
  /** Folder to upload to (within base folder) */
  folder?: UploadFolder | string;
  /** Resource type (image, video, raw, auto) */
  resourceType?: CloudinaryResourceType;
  /** Custom public ID (filename) */
  publicId?: string;
  /** Transformation options */
  transformation?: CloudinaryTransformation;
  /** Tags for the resource */
  tags?: string[];
  /** Whether to overwrite existing file with same public ID */
  overwrite?: boolean;
  /** Context metadata */
  context?: Record<string, string>;
  /** Access mode (public or authenticated) */
  accessMode?: 'public' | 'authenticated';
}

/**
 * Transformation options for images
 */
export interface CloudinaryTransformation {
  /** Width in pixels */
  width?: number;
  /** Height in pixels */
  height?: number;
  /** Crop mode */
  crop?: 'scale' | 'fit' | 'fill' | 'pad' | 'thumb' | 'crop';
  /** Gravity for crop positioning */
  gravity?: 'auto' | 'face' | 'center' | 'north' | 'south' | 'east' | 'west';
  /** Quality (1-100 or 'auto') */
  quality?: number | 'auto' | 'auto:best' | 'auto:good' | 'auto:eco' | 'auto:low';
  /** Format to convert to */
  format?: 'jpg' | 'png' | 'gif' | 'webp' | 'avif' | 'auto';
  /** Fetch format */
  fetchFormat?: 'auto';
  /** Effect */
  effect?: string;
  /** Background color */
  background?: string;
  /** Radius for rounded corners */
  radius?: number | 'max';
  /** Angle for rotation */
  angle?: number;
  /** Border */
  border?: string;
}

/**
 * Result from Cloudinary upload
 */
export interface UploadResult {
  /** Cloudinary public ID */
  publicId: string;
  /** Secure URL to access the file */
  url: string;
  /** Secure URL (alias) */
  secureUrl: string;
  /** Original filename */
  originalFilename: string;
  /** File format/extension */
  format: string;
  /** Resource type */
  resourceType: CloudinaryResourceType;
  /** File size in bytes */
  bytes: number;
  /** Width (for images/videos) */
  width?: number;
  /** Height (for images/videos) */
  height?: number;
  /** Duration in seconds (for videos) */
  duration?: number;
  /** Created at timestamp */
  createdAt: Date;
  /** Folder path in Cloudinary */
  folder: string;
  /** Asset ID */
  assetId: string;
  /** Version ID */
  versionId: string;
  /** ETag */
  etag: string;
  /** Placeholder URL (for lazy loading) */
  placeholder?: string;
  /** Tags */
  tags?: string[];
}

/**
 * Options for deleting files
 */
export interface DeleteOptions {
  /** Resource type */
  resourceType?: CloudinaryResourceType;
  /** Whether to invalidate CDN cache */
  invalidate?: boolean;
}

/**
 * Result from delete operation
 */
export interface DeleteResult {
  /** Public ID of deleted resource */
  publicId: string;
  /** Result status */
  result: 'ok' | 'not found';
}

/**
 * Bulk delete result
 */
export interface BulkDeleteResult {
  /** Successfully deleted public IDs */
  deleted: Record<string, string>;
  /** Partial results */
  partial: boolean;
}

/**
 * File validation result
 */
export interface FileValidation {
  /** Whether the file is valid */
  valid: boolean;
  /** Error message if invalid */
  error?: string;
  /** Detected resource type */
  resourceType?: CloudinaryResourceType;
}

/**
 * Transformation preset for common use cases
 */
export interface TransformationPreset {
  name: string;
  transformation: CloudinaryTransformation;
}

/**
 * URL generation options
 */
export interface UrlOptions {
  /** Transformation to apply */
  transformation?: CloudinaryTransformation;
  /** Resource type */
  resourceType?: CloudinaryResourceType;
  /** Whether to use secure URL */
  secure?: boolean;
  /** Format to deliver */
  format?: string;
}
