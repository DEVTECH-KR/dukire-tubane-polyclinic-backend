import { SetMetadata } from '@nestjs/common';
import { AdminRole } from '@shared/enums';

export const ROLES_KEY = 'roles';

/**
 * Roles Decorator
 * Specifies required roles for a route
 */
export const Roles = (...roles: AdminRole[]) => SetMetadata(ROLES_KEY, roles);
