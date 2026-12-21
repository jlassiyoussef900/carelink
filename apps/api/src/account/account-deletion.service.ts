import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  APPOINTMENT_STATUS_CHANGED,
  type AppointmentStatusChanged,
} from '../appointments/appointment-events.js';
import { PasswordService } from '../auth/password.service.js';
import { startOfTunisDay, tunisDate } from '../availability/tunis-time.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { DeleteAccount } from './account.schemas.js';

type Tx = Prisma.TransactionClient;

/** Shown wherever the name was. */
const DELETED_NAME = { firstName: 'Compte', lastName: 'supprimé' };

/**
 * Removes who the patient was and keeps what happened: appointments, what
 * doctors wrote, and the audit log.
 */
@Injectable()
export class AccountDeletionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly events: EventEmitter2,
  ) {}

  async delete(userId: string, { password }: DeleteAccount) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        passwordHash: true,
        firstName: true,
        lastName: true,
        roles: { select: { role: true } },
        patientProfile: { select: { id: true } },
      },
    });
    // 403, not 401: the session is fine.
    if (!(await this.passwords.verify(password, user.passwordHash))) {
      throw new ForbiddenException('Mot de passe incorrect');
    }
    const patientId = user.patientProfile?.id;
    if (!patientId || user.roles.some(({ role }) => role !== 'patient')) {
      throw new ForbiddenException(
        'Un compte professionnel est fermé par l’administration',
      );
    }
    const name = `${user.firstName} ${user.lastName}`;
    const cancelled = await this.prisma.$transaction(
      async (tx) => {
        // A booking of this patient, or a second deletion, waits here.
        await tx.$queryRaw`SELECT id FROM patient_profiles WHERE id = ${patientId}::uuid FOR UPDATE`;
        await this.refuseIfNeeded(tx, userId, patientId);
        const appointments = await this.cancelAppointments(tx, patientId);
        await this.eraseContent(tx, userId, patientId);
        await this.closeAccess(tx, userId, patientId, name);
        await this.eraseIdentity(tx, userId, patientId);
        return appointments;
      },
      // Neon can need a few seconds to wake up.
      { maxWait: 10_000, timeout: 15_000 },
    );
    for (const { id, from, doctor } of cancelled) {
      await this.events.emitAsync(APPOINTMENT_STATUS_CHANGED, {
        appointmentId: id,
        status: 'cancelled',
        from,
        actor: 'patient',
        doctorUserId: doctor.userId,
        patientUserId: userId,
      } satisfies AppointmentStatusChanged);
    }
  }

  private async refuseIfNeeded(tx: Tx, userId: string, patientId: string) {
    const child = await tx.familyLink.findFirst({
      where: { memberId: userId, kind: 'guardian', status: 'active' },
      select: { id: true },
    });
    if (child) {
      throw new ConflictException(
        'Vous gérez le profil d’un enfant. Supprimez d’abord ce profil dans « Ma famille »',
      );
    }
    const here = await tx.appointment.findFirst({
      where: {
        patientId,
        status: { in: ['checked_in', 'in_progress'] },
        startsAt: { gte: startOfTunisDay(tunisDate(new Date())) },
      },
      select: { id: true },
    });
    if (here) {
      throw new ConflictException(
        'Vous êtes enregistré au cabinet. Réessayez après votre consultation',
      );
    }
  }

  private async cancelAppointments(tx: Tx, patientId: string) {
    const cancel = async (from: 'pending' | 'confirmed') => {
      const rows = await tx.appointment.updateManyAndReturn({
        where: { patientId, status: from, endsAt: { gt: new Date() } },
        data: {
          status: 'cancelled',
          // A request to move lets go of the appointment it would replace.
          ...(from === 'pending' && { rescheduledFromId: null }),
        },
        select: { id: true, doctor: { select: { userId: true } } },
      });
      return rows.map((row) => ({ ...row, from }));
    };
    return [...(await cancel('pending')), ...(await cancel('confirmed'))];
  }

  private async eraseContent(tx: Tx, userId: string, patientId: string) {
    await tx.expense.deleteMany({ where: { patientId } });
    await tx.stockAlert.deleteMany({ where: { patientId } });
    await tx.document.deleteMany({ where: { patientId } });
    await tx.treatment.deleteMany({ where: { patientId } });
    await tx.medicalEntry.deleteMany({
      where: { patientId, source: 'patient' },
    });
    await tx.notification.deleteMany({ where: { userId } });
  }

  private async closeAccess(
    tx: Tx,
    userId: string,
    patientId: string,
    name: string,
  ) {
    const now = new Date();
    await tx.recordShare.updateMany({
      where: { patientId, revokedAt: null },
      data: { revokedAt: now },
    });
    // Invitations are the only notices that show a name.
    const helpers = await tx.familyLink.findMany({
      where: { patientId },
      select: { memberId: true },
    });
    await tx.notification.deleteMany({
      where: {
        userId: { in: helpers.map(({ memberId }) => memberId) },
        type: 'family_invitation',
        content: { startsWith: `${name} ` },
      },
    });
    const ended = await tx.familyLink.updateManyAndReturn({
      where: {
        status: { not: 'ended' },
        OR: [{ patientId }, { memberId: userId }],
      },
      data: { status: 'ended', endedAt: now },
      select: { memberId: true, patient: { select: { userId: true } } },
    });
    await tx.notification.createMany({
      data: ended.map(({ memberId, patient }) => ({
        userId: memberId === userId ? patient.userId : memberId,
        type: 'family_update' as const,
        content: 'Un accès familial est terminé.',
      })),
    });
  }

  private async eraseIdentity(tx: Tx, userId: string, patientId: string) {
    await tx.passwordReset.deleteMany({ where: { userId } });
    await tx.photo.deleteMany({ where: { user: { id: userId } } });
    await tx.patientProfile.update({
      where: { id: patientId },
      data: { dateOfBirth: null, cityId: null },
    });
    await tx.user.update({
      where: { id: userId },
      data: {
        ...DELETED_NAME,
        email: null,
        passwordHash: null,
        phone: null,
        status: 'deleted',
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: userId,
        action: 'account.deleted',
        resourceType: 'user',
        resourceId: userId,
      },
    });
  }
}
