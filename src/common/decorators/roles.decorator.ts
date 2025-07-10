import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';

// Define UserRole enum here if it does not exist elsewhere
export enum UserRole {
  ADMIN = 'admin',
  OPERATOR = 'operator',
  USER = 'guest',
}

// The key used in the RolesGuard to fetch the required roles
export const ROLES_KEY = 'roles';

// Usage: @Roles(UserRole.ADMIN, UserRole.OPERATOR)
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);