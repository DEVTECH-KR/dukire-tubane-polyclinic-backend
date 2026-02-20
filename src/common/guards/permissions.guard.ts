import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '@common/decorators/permissions.decorator';
import { Permission } from '@shared/enums';
import { User } from '@modules/auth/entities/user.entity';

/**
 * Permissions Guard
 * Checks if user has required permissions for the route
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<Permission[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    // No permissions required
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user: User = request.user;

    if (!user) {
      throw new ForbiddenException('Accès refusé');
    }

    const hasPermission = user.hasAnyPermission(requiredPermissions);

    if (!hasPermission) {
      throw new ForbiddenException(
        'Vous n\'avez pas les permissions nécessaires pour cette action',
      );
    }

    return true;
  }
}
