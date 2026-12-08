import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { ROLES_KEY } from '../decorators/roles.decorator';
import type { UserRole } from '../roles';

describe('RolesGuard', () => {
  it('allows an admin route for an admin user', () => {
    const guard = new RolesGuard(new Reflector());
    const context = createContext(['ADMIN'], { role: 'ADMIN' });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('rejects a non-admin user from an admin route', () => {
    const guard = new RolesGuard(new Reflector());
    const context = createContext(['ADMIN'], { role: 'USER' });

    expect(() => guard.canActivate(context)).toThrow(
      new ForbiddenException('Insufficient permissions'),
    );
  });

  it('allows routes without role metadata', () => {
    const guard = new RolesGuard(new Reflector());
    const context = createContext(undefined, { role: 'USER' });

    expect(guard.canActivate(context)).toBe(true);
  });
});

function createContext(
  roles: UserRole[] | undefined,
  user: { role: string },
): Parameters<RolesGuard['canActivate']>[0] {
  const handler = () => undefined;
  if (roles) {
    Reflect.defineMetadata(ROLES_KEY, roles, handler);
  }

  return {
    getHandler: () => handler,
    getClass: () => class TestController {},
    switchToHttp: () => ({
      getRequest: () => ({ user }),
      getResponse: () => undefined,
      getNext: () => undefined,
    }),
  } as never;
}
