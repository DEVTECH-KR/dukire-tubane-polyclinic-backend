import { SetMetadata } from '@nestjs/common';
import { Permission } from '@shared/enums';

export const PERMISSIONS_KEY = 'permissions';

/**
 * Permissions Decorator
 * Specifies required permissions for a route
 * User needs at least one of the specified permissions
 */
export const Permissions = (...permissions: Permission[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
