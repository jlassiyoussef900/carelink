import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../generated/prisma/client.js';
import type { AuthRequest } from './auth-request.js';
import { ROLES_KEY } from './roles.decorator.js';

/** Runs after JwtAuthGuard. Role checks only: each feature still checks ownership. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required?.length) return true;

    const { user } = context.switchToHttp().getRequest<AuthRequest>();
    if (!user) throw new UnauthorizedException('Connectez-vous d’abord');
    if (!required.some((role) => user.roles.includes(role))) {
      throw new ForbiddenException('Vous n’avez pas accès à cette page');
    }
    return true;
  }
}
