import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service.js';
import type { AuthRequest } from './auth-request.js';
import { extractToken } from './jwt-auth.guard.js';

/**
 * Runs before every route (global guard). When the request carries a valid
 * token for an active user, sets `req.user`. It never refuses a request:
 * protected routes do that with JwtAuthGuard, or with
 * `@CurrentUser('doctor')` from `common/current-user.ts`.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthRequest>();
    if (req.user) return true;
    const token = extractToken(req);
    if (!token) return true;

    const payload = await this.jwt
      .verifyAsync<{ sub: string; iat: number }>(token)
      .catch(() => undefined);
    if (!payload) return true;

    const user = await this.auth.findActiveUser(payload.sub, payload.iat);
    if (user) req.user = user;
    return true;
  }
}
