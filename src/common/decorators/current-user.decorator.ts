import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from '@modules/auth/entities/user.entity';

/**
 * Current User Decorator
 * Gets the current authenticated user from the request
 */
export const CurrentUser = createParamDecorator(
  (data: keyof User | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as User;

    if (!user) {
      return null;
    }

    return data ? user[data] : user;
  },
);
