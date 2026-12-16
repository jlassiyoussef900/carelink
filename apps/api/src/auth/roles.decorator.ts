import { SetMetadata } from '@nestjs/common';
import type { Role } from '../generated/prisma/client.js';

export const ROLES_KEY = 'roles';

/** Use with `@UseGuards(JwtAuthGuard, RolesGuard)`. Any one of the roles is enough. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
