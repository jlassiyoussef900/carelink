import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../common/current-user.js';
import type { Prisma } from '../generated/prisma/client.js';
import { isUniqueError } from '../prisma/errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  Can,
  ChangeLink,
  NewCaregiver,
  NewChild,
} from './family.schemas.js';

// Neon can need a few seconds to wake up.
const TX = { maxWait: 10_000, timeout: 10_000 };
const names = { select: { firstName: true, lastName: true } } as const;
const linkFields = {
  id: true,
  patientId: true,
  kind: true,
  relationship: true,
  status: true,
  canAppointments: true,
  canTreatments: true,
  canRecord: true,
  patient: { select: { user: names } },
  member: names,
} satisfies Prisma.FamilyLinkSelect;
type LinkRow = Prisma.FamilyLinkGetPayload<{ select: typeof linkFields }>;

const toColumns = (can: Can) => ({
  canAppointments: can.appointments,
  canTreatments: can.treatments,
  canRecord: can.record,
});
const toView = (
  row: LinkRow,
  person: { firstName: string; lastName: string },
) => ({
  id: row.id,
  patientId: row.patientId,
  kind: row.kind,
  relationship: row.relationship,
  status: row.status,
  ...person,
  can: {
    appointments: row.canAppointments,
    treatments: row.canTreatments,
    record: row.canRecord,
  },
});
const messages = {
  accepted: 'Votre invitation familiale est acceptée.',
  changed: 'Vos accès pour un proche ont changé.',
  ended: 'Un accès familial est terminé.',
};

@Injectable()
export class FamilyService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: AuthUser) {
    const find = (where: Prisma.FamilyLinkWhereInput) =>
      this.prisma.familyLink.findMany({
        where: { ...where, status: { not: 'ended' } },
        select: linkFields,
        orderBy: { createdAt: 'asc' },
      });
    const [helping, caregivers] = await Promise.all([
      find({ memberId: user.id }),
      find({ patient: { userId: user.id } }),
    ]);
    const views = helping.map((row) => toView(row, row.patient.user));
    return {
      people: views.filter((link) => link.status === 'active'),
      invitations: views.filter((link) => link.status === 'pending'),
      caregivers: caregivers.map((row) => toView(row, row.member)),
    };
  }

  addChild(user: AuthUser, dto: NewChild) {
    return this.prisma.$transaction(async (tx) => {
      const child = await tx.patientProfile.create({
        data: {
          dateOfBirth: new Date(dto.dateOfBirth),
          user: {
            create: {
              firstName: dto.firstName,
              lastName: dto.lastName,
              roles: { create: { role: 'patient' } },
            },
          },
        },
        select: { id: true },
      });
      const link = await tx.familyLink.create({
        data: {
          patientId: child.id,
          memberId: user.id,
          kind: 'guardian',
          relationship: dto.relationship,
          status: 'active',
          acceptedAt: new Date(),
          ...toColumns({ appointments: true, treatments: true, record: true }),
        },
        select: linkFields,
      });
      await audit(tx, user, 'family_child.created', 'patient', child.id);
      return toView(link, link.patient.user);
    }, TX);
  }

  /** Only an unused profile: health data is never deleted here. */
  async removeChild(user: AuthUser, patientId: string) {
    await this.prisma.$transaction(async (tx) => {
      const link = await tx.familyLink.findFirst({
        where: {
          patientId,
          memberId: user.id,
          kind: 'guardian',
          status: 'active',
        },
        select: { patient: { select: { userId: true } } },
      });
      if (!link) throw new NotFoundException('Personne introuvable');
      // Waits for a booking of this child, then sees it below.
      await tx.$queryRaw`SELECT id FROM patient_profiles WHERE id = ${patientId}::uuid FOR UPDATE`;
      const used = await Promise.all([
        tx.appointment.count({ where: { patientId } }),
        tx.treatment.count({ where: { patientId } }),
        tx.medicalEntry.count({ where: { patientId } }),
        tx.expense.count({ where: { childId: patientId } }),
      ]);
      if (used.some((count) => count > 0)) {
        throw new ConflictException(
          'Ce profil a déjà des rendez-vous, des traitements, un dossier ou des dépenses',
        );
      }
      await tx.user.delete({ where: { id: link.patient.userId } });
      await audit(tx, user, 'family_child.deleted', 'patient', patientId);
    }, TX);
  }

  async invite(user: AuthUser, dto: NewCaregiver) {
    const [patient, member] = await Promise.all([
      this.prisma.patientProfile.findUnique({
        where: { userId: user.id },
        select: { id: true, user: names },
      }),
      this.prisma.user.findFirst({
        where: {
          email: dto.email,
          status: 'active',
          roles: { some: { role: 'patient' } },
        },
        select: { id: true },
      }),
    ]);
    if (!patient) throw new ForbiddenException('Profil patient introuvable');
    // The same answer for an unknown email and for another kind of account.
    if (!member) {
      throw new NotFoundException('Aucun compte patient avec cet e-mail');
    }
    if (member.id === user.id) {
      throw new ForbiddenException('Vous ne pouvez pas vous inviter vous-même');
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        const link = await tx.familyLink.create({
          data: {
            patientId: patient.id,
            memberId: member.id,
            kind: 'caregiver',
            relationship: dto.relationship,
            status: 'pending',
            ...toColumns(dto.can),
          },
          select: linkFields,
        });
        await audit(tx, user, 'family_link.invited', 'family_link', link.id);
        await tx.notification.create({
          data: {
            userId: member.id,
            type: 'family_invitation',
            content: `${patient.user.firstName} ${patient.user.lastName} vous invite à l’aider sur CareLink.`,
          },
        });
        return toView(link, link.member);
      }, TX);
    } catch (error) {
      if (isUniqueError(error)) {
        throw new ConflictException('Cette personne est déjà invitée');
      }
      throw error;
    }
  }

  accept(user: AuthUser, id: string) {
    return this.change(
      user,
      { id, memberId: user.id, status: 'pending' },
      { status: 'active', acceptedAt: new Date() },
      'accepted',
    );
  }

  /** Only the patient decides what a caregiver can do. */
  changeAccess(user: AuthUser, id: string, { can }: ChangeLink) {
    return this.change(
      user,
      {
        id,
        kind: 'caregiver',
        status: { not: 'ended' },
        patient: { userId: user.id },
      },
      toColumns(can),
      'changed',
    );
  }

  /** Withdraw, decline, remove or leave. Not for a guardian. */
  end(user: AuthUser, id: string) {
    return this.change(
      user,
      {
        id,
        kind: 'caregiver',
        status: { not: 'ended' },
        OR: [{ memberId: user.id }, { patient: { userId: user.id } }],
      },
      { status: 'ended', endedAt: new Date() },
      'ended',
    );
  }

  /** The condition is in the UPDATE, so of two changes at once only one fits. */
  private async change(
    user: AuthUser,
    where: Prisma.FamilyLinkWhereInput,
    data: Prisma.FamilyLinkUncheckedUpdateManyInput,
    action: keyof typeof messages,
  ) {
    await this.prisma.$transaction(async (tx) => {
      const [link] = await tx.familyLink.updateManyAndReturn({
        where,
        data,
        select: {
          id: true,
          memberId: true,
          patient: { select: { userId: true } },
        },
      });
      if (!link) throw new NotFoundException('Accès introuvable');
      await audit(tx, user, `family_link.${action}`, 'family_link', link.id);
      const other =
        link.memberId === user.id ? link.patient.userId : link.memberId;
      await tx.notification.create({
        data: {
          userId: other,
          type: 'family_update',
          content: messages[action],
        },
      });
    }, TX);
  }
}

function audit(
  tx: Prisma.TransactionClient,
  actor: AuthUser,
  action: string,
  resourceType: string,
  resourceId: string,
) {
  return tx.auditLog.create({
    data: { actorId: actor.id, action, resourceType, resourceId },
  });
}
