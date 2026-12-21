import {
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AuthUser } from '../common/current-user.js';

export type Area = 'appointments' | 'treatments' | 'record';
export interface ActsForRule {
  area: Area;
  guardianOnly: boolean;
}

/** `user` is the patient; `actor` is the person at the keyboard. */
export type ActingRequest = Omit<Request, 'user'> & {
  user?: AuthUser;
  actor?: AuthUser;
};

export const ACTS_FOR = 'actsFor';

/** This route can be used for a family member who opened this area. */
export const ActsFor = (area: Area, who?: 'guardian') =>
  SetMetadata(ACTS_FOR, {
    area,
    guardianOnly: who === 'guardian',
  } satisfies ActsForRule);

/** The person who is really logged in, also when acting for someone. */
export const Actor = createParamDecorator(
  (_: unknown, context: ExecutionContext): AuthUser | undefined => {
    const req = context.switchToHttp().getRequest<ActingRequest>();
    return req.actor ?? req.user;
  },
);
