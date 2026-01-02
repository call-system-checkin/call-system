import { ForbiddenException } from '@nestjs/common';
import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { ROLES_KEY, UserRole } from '../../common/decorators/roles.decorator';

const createExecutionContext = (user: any = {}) =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
    getHandler: () => ({}),
    getClass: () => ({}),
  }) as unknown as ExecutionContext;

describe('RolesGuard', () => {
  afterEach(() => jest.resetAllMocks());

  it('allows when no roles required', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(createExecutionContext())).toBe(true);
  });

  it('throws when role missing', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([UserRole.OPERATOR]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(() => guard.canActivate(createExecutionContext({ role: UserRole.USER }))).toThrow(
      ForbiddenException,
    );
  });

  it('passes with required role', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([UserRole.OPERATOR]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(createExecutionContext({ role: UserRole.OPERATOR }))).toBe(true);
  });
});

