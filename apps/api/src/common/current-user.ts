import {
  createParamDecorator,
  ForbiddenException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import type { Role } from '../generated/prisma/client.js';

/** What the auth guard must put in `request.user` after checking the token. */
export interface AuthUser {
  id: string;
  roles: Role[];
}

/**
 * The logged-in user, who must have the given role: `@CurrentUser('doctor')`.
 * Answers 401 when nobody is logged in and 403 when the role is missing, so a
 * route stays closed if the auth guard is missing.
 */
export const CurrentUser = createParamDecorator(
  (role: Role, context: ExecutionContext): AuthUser => {
    const { user } = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    if (!user) throw new UnauthorizedException('Connectez-vous d’abord');
    if (!user.roles.includes(role)) {
      throw new ForbiddenException('Vous n’avez pas accès à cette page');
    }
    return user;
  },
);
