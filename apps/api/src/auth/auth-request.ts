import type { Request } from 'express';
import type { AuthUser } from './auth-user.js';

export type AuthRequest = Request & {
  cookies?: Record<string, string | undefined>;
  /** Set by JwtAuthGuard. */
  user?: AuthUser;
};
