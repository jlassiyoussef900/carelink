import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthService } from './auth.service.js';
import type { AuthRequest } from './auth-request.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

const user = {
  id: 'user-1',
  email: 'sami@carelink.test',
  firstName: 'Sami',
  lastName: 'Demo',
  phone: null,
  roles: ['patient' as const],
  hasDoctorProfile: false,
  photoId: null,
};

function contextFor(req: Partial<AuthRequest>) {
  return {
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  const jwt = new JwtService({ secret: 'test-secret-test-secret-test-secret' });
  const findActiveUser = vi.fn();
  const guard = new JwtAuthGuard(jwt, {
    findActiveUser,
  } as unknown as AuthService);

  beforeEach(() => findActiveUser.mockReset().mockResolvedValue(user));

  it('accepts a valid token from the cookie and attaches the user', async () => {
    const req: Partial<AuthRequest> = {
      cookies: { carelink_token: await jwt.signAsync({ sub: 'user-1' }) },
      headers: {},
    };
    await expect(guard.canActivate(contextFor(req))).resolves.toBe(true);
    expect(req.user).toEqual(user);
    // With the token's date, so a password reset can end older sessions.
    expect(findActiveUser).toHaveBeenCalledWith('user-1', expect.any(Number));
  });

  it('accepts a valid Bearer token', async () => {
    const token = await jwt.signAsync({ sub: 'user-1' });
    const req = { cookies: {}, headers: { authorization: `Bearer ${token}` } };
    await expect(guard.canActivate(contextFor(req))).resolves.toBe(true);
  });

  it('rejects a request without a token', async () => {
    await expect(
      guard.canActivate(contextFor({ cookies: {}, headers: {} })),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects a token signed with another secret', async () => {
    const forged = await new JwtService({
      secret: 'another-secret-another-secret-xx',
    }).signAsync({ sub: 'user-1' });
    const req = { cookies: { carelink_token: forged }, headers: {} };
    await expect(guard.canActivate(contextFor(req))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects an expired token', async () => {
    const expired = await jwt.signAsync({
      sub: 'user-1',
      exp: Math.floor(Date.now() / 1000) - 10,
    });
    const req = { cookies: { carelink_token: expired }, headers: {} };
    await expect(guard.canActivate(contextFor(req))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects a suspended or deleted user', async () => {
    findActiveUser.mockResolvedValue(null);
    const req = {
      cookies: { carelink_token: await jwt.signAsync({ sub: 'user-1' }) },
      headers: {},
    };
    await expect(guard.canActivate(contextFor(req))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('reuses the user SessionGuard already loaded', async () => {
    const req: Partial<AuthRequest> = { user, headers: {} };
    await expect(guard.canActivate(contextFor(req))).resolves.toBe(true);
    expect(findActiveUser).not.toHaveBeenCalled();
  });
});
