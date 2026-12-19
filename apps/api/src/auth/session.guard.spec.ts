import type { ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthService } from './auth.service.js';
import type { AuthRequest } from './auth-request.js';
import { SessionGuard } from './session.guard.js';

const user = {
  id: 'user-1',
  email: 'dr.amira@carelink.test',
  firstName: 'Amira',
  lastName: 'Demo',
  phone: null,
  roles: ['doctor' as const],
  hasDoctorProfile: true,
  photoId: null,
};

function contextFor(req: Partial<AuthRequest>) {
  return {
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
}

describe('SessionGuard', () => {
  const jwt = new JwtService({ secret: 'test-secret-test-secret-test-secret' });
  const findActiveUser = vi.fn();
  const guard = new SessionGuard(jwt, {
    findActiveUser,
  } as unknown as AuthService);

  beforeEach(() => findActiveUser.mockReset().mockResolvedValue(user));

  it('sets the user when a valid token is sent', async () => {
    const req: Partial<AuthRequest> = {
      cookies: { carelink_token: await jwt.signAsync({ sub: 'user-1' }) },
      headers: {},
    };
    await expect(guard.canActivate(contextFor(req))).resolves.toBe(true);
    expect(req.user).toEqual(user);
  });

  it('lets an anonymous request through without a user', async () => {
    const req: Partial<AuthRequest> = { headers: {} };
    await expect(guard.canActivate(contextFor(req))).resolves.toBe(true);
    expect(req.user).toBeUndefined();
    expect(findActiveUser).not.toHaveBeenCalled();
  });

  it('ignores a forged token instead of refusing the request', async () => {
    const forged = await new JwtService({
      secret: 'another-secret-another-secret-another',
    }).signAsync({ sub: 'user-1' });
    const req: Partial<AuthRequest> = {
      cookies: { carelink_token: forged },
      headers: {},
    };
    await expect(guard.canActivate(contextFor(req))).resolves.toBe(true);
    expect(req.user).toBeUndefined();
    expect(findActiveUser).not.toHaveBeenCalled();
  });

  it('sets no user when the account is no longer active', async () => {
    findActiveUser.mockResolvedValue(null);
    const req: Partial<AuthRequest> = {
      headers: {
        authorization: `Bearer ${await jwt.signAsync({ sub: 'user-1' })}`,
      },
    };
    await expect(guard.canActivate(contextFor(req))).resolves.toBe(true);
    expect(req.user).toBeUndefined();
  });
});
