import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service.js';
import type { AuthRequest } from './auth-request.js';
import { AUTH_COOKIE } from './constants.js';

const SESSION_EXPIRED = 'Your session has expired. Please log in again';

/** Web pages send the cookie; the mobile app would send a Bearer header. */
export function extractToken(req: AuthRequest): string | undefined {
  const fromCookie = req.cookies?.[AUTH_COOKIE];
  if (fromCookie) return fromCookie;
  const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
  return scheme === 'Bearer' && token ? token : undefined;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthRequest>();
    // SessionGuard already checked the token and loaded the user.
    if (req.user) return true;
    const token = extractToken(req);
    if (!token) throw new UnauthorizedException('Connectez-vous d’abord');

    let payload: { sub: string; iat: number };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException(SESSION_EXPIRED);
    }

    const user = await this.auth.findActiveUser(payload.sub, payload.iat);
    if (!user) throw new UnauthorizedException(SESSION_EXPIRED);
    req.user = user;
    return true;
  }
}
