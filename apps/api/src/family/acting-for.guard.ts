import {
  BadRequestException,
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service.js';
import { ACTS_FOR, type ActingRequest, type ActsForRule } from './acts-for.js';
import { uuidSchema } from './family.schemas.js';

export const PATIENT_HEADER = 'x-patient-id';
const allowed = {
  appointments: { canAppointments: true },
  treatments: { canTreatments: true },
  record: { canRecord: true },
} as const;

/**
 * With the header, the request runs as that patient and nothing else: the
 * helper's own roles don't follow. Runs after SessionGuard. A route without
 * `@ActsFor()` refuses the header, so it can't act on the wrong person.
 */
@Injectable()
export class ActingForGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<ActingRequest>();
    const header = req.headers[PATIENT_HEADER];
    if (header === undefined) return true;
    if (!req.user) throw new UnauthorizedException('Connectez-vous d’abord');
    const rule = this.reflector.getAllAndOverride<ActsForRule | undefined>(
      ACTS_FOR,
      [context.getHandler(), context.getClass()],
    );
    if (!rule) {
      throw new BadRequestException(
        'Cette action est seulement pour vous-même',
      );
    }
    if (!req.user.roles.includes('patient')) {
      throw new ForbiddenException('Cette action est réservée aux patients');
    }
    const patientId = uuidSchema.safeParse(header);
    const link =
      patientId.success &&
      (await this.prisma.familyLink.findFirst({
        where: {
          patientId: patientId.data,
          memberId: req.user.id,
          status: 'active',
          ...allowed[rule.area],
          patient: { user: { status: 'active' } },
        },
        select: { kind: true, patient: { select: { userId: true } } },
      }));
    if (!link) throw new NotFoundException('Personne introuvable');
    if (rule.guardianOnly && link.kind !== 'guardian') {
      throw new ForbiddenException('Vous n’avez pas cet accès');
    }
    req.actor = req.user;
    req.user = { id: link.patient.userId, roles: ['patient'] };
    return true;
  }
}
