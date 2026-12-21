import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Roles } from './roles.decorator.js';
import { RolesGuard } from './roles.guard.js';

class TestController {
  @Roles('doctor', 'secretary')
  staffOnly(this: void) {}

  anyone(this: void) {}
}

function contextFor(handler: () => void, roles: string[]) {
  return {
    getHandler: () => handler,
    getClass: () => TestController,
    switchToHttp: () => ({ getRequest: () => ({ user: { roles } }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());

  it('allows a user with one of the roles', () => {
    expect(
      guard.canActivate(
        contextFor(TestController.prototype.staffOnly, ['secretary']),
      ),
    ).toBe(true);
  });

  it('refuses a user without any of the roles with 403', () => {
    expect(() =>
      guard.canActivate(
        contextFor(TestController.prototype.staffOnly, ['patient']),
      ),
    ).toThrow(ForbiddenException);
  });

  it('allows any logged-in user when the route has no @Roles', () => {
    expect(
      guard.canActivate(
        contextFor(TestController.prototype.anyone, ['patient']),
      ),
    ).toBe(true);
  });
});
