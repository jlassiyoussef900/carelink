import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { tunisDate } from '../availability/tunis-time.js';
import type { AuthUser } from '../common/current-user.js';
import type { Prisma } from '../generated/prisma/client.js';
import { isUniqueError } from '../prisma/errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  EntryBody,
  ShareBody,
  TimelineQuery,
} from './medical-record.schemas.js';

const entryFields = {
  id: true,
  kind: true,
  title: true,
  details: true,
  occurredOn: true,
  endedOn: true,
  reaction: true,
  severity: true,
  dose: true,
  appointmentId: true,
  followUpOn: true,
  source: true,
  authorId: true,
  replacesId: true,
  createdAt: true,
  author: { select: { firstName: true, lastName: true } },
} satisfies Prisma.MedicalEntrySelect;

type EntryRow = Prisma.MedicalEntryGetPayload<{ select: typeof entryFields }>;

/** Date columns come back as midnight UTC. */
const toDay = (date: Date | null) => date?.toISOString().slice(0, 10) ?? null;
const fromDay = (day: string) => new Date(`${day}T00:00:00Z`);

function toEntry(row: EntryRow, userId: string) {
  const { authorId, replacesId, ...entry } = row;
  return {
    ...entry,
    occurredOn: toDay(row.occurredOn),
    endedOn: toDay(row.endedOn),
    followUpOn: toDay(row.followUpOn),
    /** It replaced an earlier version. */
    corrected: replacesId !== null,
    /** Only the author can correct or remove it. */
    canChange: authorId === userId,
  };
}

/** Who writes, in whose record. A doctor only gets here with an open share. */
interface Writer {
  userId: string;
  patientId: string;
  /** Set for a doctor. */
  doctorId?: string;
}

const TX = { maxWait: 10_000, timeout: 10_000 };

@Injectable()
export class MedicalRecordService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- Patient ----------

  /** `actor` is the person asking: the patient, or a family member. */
  async patientTimeline(
    user: AuthUser,
    actor: AuthUser,
    { kind }: TimelineQuery,
  ) {
    const patientId = await this.patientId(user);
    return this.prisma.$transaction(async (tx) => {
      if (actor.id !== user.id) {
        await this.audit(
          tx,
          actor.id,
          'medical_record.read',
          'patient',
          patientId,
          'personal',
        );
      }
      return { entries: await this.timeline(tx, patientId, actor.id, kind) };
    }, TX);
  }

  async patientAdd(user: AuthUser, actor: AuthUser, body: EntryBody) {
    if (body.kind === 'consultation') {
      throw new ForbiddenException(
        'Seul un médecin rédige un compte rendu de consultation',
      );
    }
    const writer = { userId: actor.id, patientId: await this.patientId(user) };
    return this.add(writer, body);
  }

  async patientCorrect(
    user: AuthUser,
    actor: AuthUser,
    entryId: string,
    body: EntryBody,
  ) {
    const writer = { userId: actor.id, patientId: await this.patientId(user) };
    return this.correct(writer, entryId, body);
  }

  async patientRemove(user: AuthUser, actor: AuthUser, entryId: string) {
    const writer = { userId: actor.id, patientId: await this.patientId(user) };
    await this.remove(writer, entryId);
  }

  /** Open shares, and the doctors the patient can share with. */
  async shares(user: AuthUser) {
    const patientId = await this.patientId(user);
    const [open, doctors] = await Promise.all([
      this.prisma.recordShare.findMany({
        where: { patientId, revokedAt: null },
        select: { doctorId: true, sharedAt: true },
      }),
      this.prisma.doctorProfile.findMany({
        where: { appointments: { some: this.seenBy(patientId) } },
        select: {
          id: true,
          specialty: { select: { id: true, name: true } },
          user: { select: { firstName: true, lastName: true } },
        },
        orderBy: { user: { lastName: 'asc' } },
      }),
    ]);
    const sharedAt = new Map(open.map((s) => [s.doctorId, s.sharedAt]));
    return {
      doctors: doctors.map(({ id, specialty, user: doctor }) => ({
        id,
        firstName: doctor.firstName,
        lastName: doctor.lastName,
        specialty,
        sharedAt: sharedAt.get(id) ?? null,
      })),
    };
  }

  async share(user: AuthUser, actor: AuthUser, { doctorId }: ShareBody) {
    const patientId = await this.patientId(user);
    const seen = await this.prisma.appointment.findFirst({
      where: { doctorId, ...this.seenBy(patientId) },
      select: { id: true },
    });
    if (!seen) {
      throw new ForbiddenException(
        'Vous pouvez partager votre dossier seulement avec un médecin que vous consultez',
      );
    }
    try {
      return await this.prisma.$transaction(async (tx) => {
        const share = await tx.recordShare.create({
          data: { patientId, doctorId },
          select: { id: true, doctorId: true, sharedAt: true },
        });
        await this.audit(
          tx,
          actor.id,
          'record_share.granted',
          'record_share',
          share.id,
          'personal',
        );
        return share;
      }, TX);
    } catch (error) {
      if (isUniqueError(error)) {
        throw new ConflictException(
          'Votre dossier est déjà partagé avec ce médecin',
        );
      }
      throw error;
    }
  }

  async unshare(user: AuthUser, actor: AuthUser, doctorId: string) {
    const patientId = await this.patientId(user);
    await this.prisma.$transaction(async (tx) => {
      const closed = await tx.recordShare.updateManyAndReturn({
        where: { patientId, doctorId, revokedAt: null },
        data: { revokedAt: new Date() },
        select: { id: true },
      });
      if (closed.length === 0) {
        throw new NotFoundException('Ce partage n’existe pas');
      }
      await this.audit(
        tx,
        actor.id,
        'record_share.revoked',
        'record_share',
        closed[0].id,
        'personal',
      );
    }, TX);
  }

  // ---------- Doctor ----------

  /** The patients who share their record with this doctor. */
  async doctorPatients(user: AuthUser) {
    const doctorId = await this.doctorId(user);
    const shares = await this.prisma.recordShare.findMany({
      where: { doctorId, revokedAt: null },
      select: {
        sharedAt: true,
        patient: {
          select: {
            id: true,
            dateOfBirth: true,
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
      orderBy: { patient: { user: { lastName: 'asc' } } },
    });
    return shares.map(({ sharedAt, patient }) => ({
      id: patient.id,
      firstName: patient.user.firstName,
      lastName: patient.user.lastName,
      dateOfBirth: toDay(patient.dateOfBirth),
      sharedAt,
    }));
  }

  /** Reading a record is written to the audit log, in the same transaction. */
  async doctorRecord(
    user: AuthUser,
    patientId: string,
    { kind }: TimelineQuery,
  ) {
    const doctorId = await this.doctorId(user);
    return this.prisma.$transaction(async (tx) => {
      await this.lockShare(tx, patientId, doctorId);
      await this.audit(
        tx,
        user.id,
        'medical_record.read',
        'patient',
        patientId,
        'care',
      );
      const [patient, entries, toSummarize] = await Promise.all([
        tx.patientProfile.findUniqueOrThrow({
          where: { id: patientId },
          select: {
            id: true,
            dateOfBirth: true,
            user: { select: { firstName: true, lastName: true } },
          },
        }),
        this.timeline(tx, patientId, user.id, kind),
        tx.appointment.findMany({
          where: {
            doctorId,
            patientId,
            status: 'completed',
            medicalEntries: { none: { status: 'current' } },
          },
          select: { id: true, startsAt: true },
          orderBy: { startsAt: 'desc' },
        }),
      ]);
      return {
        patient: {
          id: patient.id,
          firstName: patient.user.firstName,
          lastName: patient.user.lastName,
          dateOfBirth: toDay(patient.dateOfBirth),
        },
        entries,
        toSummarize,
      };
    }, TX);
  }

  async doctorAdd(user: AuthUser, patientId: string, body: EntryBody) {
    const doctorId = await this.doctorId(user);
    return this.add({ userId: user.id, patientId, doctorId }, body);
  }

  async doctorCorrect(
    user: AuthUser,
    patientId: string,
    entryId: string,
    body: EntryBody,
  ) {
    const doctorId = await this.doctorId(user);
    return this.correct(
      { userId: user.id, patientId, doctorId },
      entryId,
      body,
    );
  }

  async doctorRemove(user: AuthUser, patientId: string, entryId: string) {
    const doctorId = await this.doctorId(user);
    await this.remove({ userId: user.id, patientId, doctorId }, entryId);
  }

  // ---------- Shared steps ----------

  private async timeline(
    db: Prisma.TransactionClient,
    patientId: string,
    userId: string,
    kind?: TimelineQuery['kind'],
  ) {
    const rows = await db.medicalEntry.findMany({
      where: { patientId, status: 'current', ...(kind && { kind }) },
      select: entryFields,
      orderBy: [{ occurredOn: 'desc' }, { createdAt: 'desc' }],
    });
    return rows.map((row) => toEntry(row, userId));
  }

  private add(writer: Writer, body: EntryBody) {
    return this.write(writer, async (tx) => {
      const data = await this.entryData(tx, writer, body);
      const row = await tx.medicalEntry.create({ data, select: entryFields });
      await this.audit(
        tx,
        writer.userId,
        'medical_entry.created',
        'medical_entry',
        row.id,
        writer.doctorId ? 'care' : 'personal',
      );
      return toEntry(row, writer.userId);
    });
  }

  /** The old entry is kept with status `replaced`; nothing is overwritten. */
  private correct(writer: Writer, entryId: string, body: EntryBody) {
    return this.write(writer, async (tx) => {
      const old = await this.ownEntry(tx, writer, entryId);
      if (old.kind !== body.kind) {
        throw new BadRequestException('Une correction garde le même type');
      }
      if (
        body.kind === 'consultation' &&
        body.appointmentId !== old.appointmentId
      ) {
        throw new BadRequestException(
          'Une correction garde le même rendez-vous',
        );
      }
      // First, so the new summary doesn't meet the old one in the unique index.
      await tx.medicalEntry.update({
        where: { id: old.id },
        data: { status: 'replaced' },
      });
      const data = await this.entryData(tx, writer, body);
      const row = await tx.medicalEntry.create({
        data: { ...data, replacesId: old.id },
        select: entryFields,
      });
      await this.audit(
        tx,
        writer.userId,
        'medical_entry.corrected',
        'medical_entry',
        row.id,
        writer.doctorId ? 'care' : 'personal',
      );
      return toEntry(row, writer.userId);
    });
  }

  /** Hidden from the timeline, but kept. */
  private remove(writer: Writer, entryId: string) {
    return this.write(writer, async (tx) => {
      const old = await this.ownEntry(tx, writer, entryId);
      await tx.medicalEntry.update({
        where: { id: old.id },
        data: { status: 'entered_in_error' },
      });
      await this.audit(
        tx,
        writer.userId,
        'medical_entry.entered_in_error',
        'medical_entry',
        old.id,
        writer.doctorId ? 'care' : 'personal',
      );
    });
  }

  /** A transaction in which a doctor's share is checked and held. */
  private async write<T>(
    writer: Writer,
    work: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (writer.doctorId) {
          await this.lockShare(tx, writer.patientId, writer.doctorId);
        }
        return work(tx);
      }, TX);
    } catch (error) {
      if (isUniqueError(error)) {
        throw new ConflictException(
          'Un compte rendu existe déjà pour ce rendez-vous',
        );
      }
      throw error;
    }
  }

  /** A current entry of this record, written by this user, locked. */
  private async ownEntry(
    tx: Prisma.TransactionClient,
    writer: Writer,
    entryId: string,
  ) {
    // Two corrections of one entry wait for each other here.
    await tx.$queryRaw`SELECT id FROM medical_entries WHERE id = ${entryId}::uuid FOR UPDATE`;
    const entry = await tx.medicalEntry.findFirst({
      where: { id: entryId, patientId: writer.patientId, status: 'current' },
      select: { id: true, kind: true, authorId: true, appointmentId: true },
    });
    if (!entry) throw new NotFoundException('Entrée introuvable');
    if (entry.authorId !== writer.userId) {
      throw new ForbiddenException(
        'Vous ne pouvez corriger que ce que vous avez écrit',
      );
    }
    return entry;
  }

  private async entryData(
    tx: Prisma.TransactionClient,
    writer: Writer,
    body: EntryBody,
  ): Promise<Prisma.MedicalEntryUncheckedCreateInput> {
    const common = {
      patientId: writer.patientId,
      authorId: writer.userId,
      source: writer.doctorId ? ('doctor' as const) : ('patient' as const),
      kind: body.kind,
      title: body.title,
      details: body.details ?? null,
    };
    switch (body.kind) {
      case 'condition':
        return {
          ...common,
          occurredOn: fromDay(body.occurredOn),
          endedOn: body.endedOn ? fromDay(body.endedOn) : null,
        };
      case 'allergy':
        return {
          ...common,
          occurredOn: fromDay(body.occurredOn),
          reaction: body.reaction ?? null,
          severity: body.severity ?? null,
        };
      case 'vaccination':
        return {
          ...common,
          occurredOn: fromDay(body.occurredOn),
          dose: body.dose ?? null,
        };
      case 'consultation': {
        const appointment = await tx.appointment.findFirst({
          where: {
            id: body.appointmentId,
            patientId: writer.patientId,
            doctorId: writer.doctorId,
            status: 'completed',
          },
          select: { startsAt: true },
        });
        if (!writer.doctorId || !appointment) {
          throw new ConflictException(
            'Un compte rendu suit une consultation terminée avec ce patient',
          );
        }
        const consultationDay = tunisDate(appointment.startsAt);
        if (body.followUpOn && body.followUpOn < consultationDay) {
          throw new BadRequestException(
            'Le prochain rendez-vous conseillé est avant la consultation',
          );
        }
        return {
          ...common,
          occurredOn: fromDay(consultationDay),
          appointmentId: body.appointmentId,
          followUpOn: body.followUpOn ? fromDay(body.followUpOn) : null,
        };
      }
    }
  }

  /**
   * Without an open share, the patient doesn't exist for this doctor (404).
   * The shared lock makes a withdrawal wait until this transaction ends.
   */
  private async lockShare(
    tx: Prisma.TransactionClient,
    patientId: string,
    doctorId: string,
  ) {
    const rows = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM record_shares
      WHERE patient_id = ${patientId}::uuid AND doctor_id = ${doctorId}::uuid
        AND revoked_at IS NULL
      FOR SHARE`;
    if (rows.length === 0) throw new NotFoundException('Patient introuvable');
  }

  /** Appointments that mean the patient consults this doctor. */
  private seenBy(patientId: string): Prisma.AppointmentWhereInput {
    return { patientId, status: { notIn: ['cancelled', 'rescheduled'] } };
  }

  /** `personal`: a patient or a family member, even one who is also a doctor. */
  private audit(
    tx: Prisma.TransactionClient,
    actorId: string,
    action: string,
    resourceType: string,
    resourceId: string,
    purpose: 'care' | 'personal',
  ) {
    return tx.auditLog.create({
      data: { actorId, action, resourceType, resourceId, purpose },
    });
  }

  private async patientId(user: AuthUser) {
    const profile = await this.prisma.patientProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!profile) throw new ForbiddenException('Profil patient introuvable');
    return profile.id;
  }

  private async doctorId(user: AuthUser) {
    const profile = await this.prisma.doctorProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!profile) {
      throw new ForbiddenException('Complétez d’abord votre profil médecin');
    }
    return profile.id;
  }
}
