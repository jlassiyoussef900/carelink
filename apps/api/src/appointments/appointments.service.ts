import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  AvailabilityService,
  TAKEN_STATUSES,
} from '../availability/availability.service.js';
import { startOfTunisDay, tunisDate } from '../availability/tunis-time.js';
import type { AuthUser } from '../common/current-user.js';
import { type AppointmentStatus, Prisma } from '../generated/prisma/client.js';
import { isOverlapError } from '../prisma/errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  APPOINTMENT_STATUS_CHANGED,
  type AppointmentMove,
  type AppointmentStatusChanged,
} from './appointment-events.js';
import type { ChangeStatus, DashboardQuery } from './appointments.schemas.js';
import {
  ACTIVE_STATUSES,
  type BookAppointment,
  findSlot,
  type Reschedule,
} from './booking.js';
import {
  type Actor,
  canReschedule,
  checkTransition,
  type Movable,
  nextStatuses,
  rescheduleProblem,
} from './transitions.js';

const person = { select: { id: true, firstName: true, lastName: true } };

/** How many past or closed appointments the patient's history shows. */
const HISTORY_LIMIT = 20;

const appointmentFields = {
  id: true,
  startsAt: true,
  endsAt: true,
  status: true,
  checkedInAt: true,
  doctor: { select: { id: true, specialty: true, user: person } },
  patient: { select: { id: true, user: person } },
  rescheduledFrom: { select: { id: true, startsAt: true, status: true } },
  rescheduledTo: { select: { id: true, startsAt: true, status: true } },
} satisfies Prisma.AppointmentSelect;

type AppointmentRow = Prisma.AppointmentGetPayload<{
  select: typeof appointmentFields;
}>;

/**
 * A request to move a confirmed appointment. The old one stays confirmed until
 * this one is accepted, so the patient never loses their time. (A request that
 * replaced an older request points to one that is already `rescheduled`.)
 */
const isMoveRequest = (row: AppointmentRow) =>
  row.status === 'pending' &&
  row.rescheduledFrom !== null &&
  row.rescheduledFrom.status !== 'rescheduled';

function movable(row: AppointmentRow): Movable {
  return {
    status: row.status,
    startsAt: row.startsAt,
    isMoveRequest: isMoveRequest(row),
    hasWaitingMove: row.rescheduledTo?.status === 'pending',
  };
}

/** The other end of a move. Its status tells a move request (old one still
 * `confirmed`) from a request that replaced another (old one `rescheduled`). */
const moment = (
  row: { id: string; startsAt: Date; status: AppointmentStatus } | null,
) => (row ? { id: row.id, startsAt: row.startsAt, status: row.status } : null);

/** What the API answers. `nextStatuses` depends on who is asking, and when. */
function toView(row: AppointmentRow, actor: Actor) {
  const { doctor, patient, rescheduledFrom, rescheduledTo, ...appointment } =
    row;
  const now = new Date();
  return {
    ...appointment,
    doctor: {
      id: doctor.id,
      firstName: doctor.user.firstName,
      lastName: doctor.user.lastName,
      specialty: doctor.specialty,
    },
    patient: {
      id: patient.id,
      firstName: patient.user.firstName,
      lastName: patient.user.lastName,
    },
    nextStatuses: nextStatuses(row, actor, now),
    canReschedule: canReschedule(movable(row), actor, now),
    /** The appointment this one moves, or moved. */
    movedFrom: moment(rescheduledFrom),
    /** Where this appointment went, once the move is done. */
    movedTo: row.status === 'rescheduled' ? moment(rescheduledTo) : null,
    /** A move request for this appointment, waiting for an answer. */
    pendingMove:
      rescheduledTo?.status === 'pending' ? moment(rescheduledTo) : null,
  };
}

/** On your own appointment you are the patient, whatever your job is. */
const isPatientOf = (user: AuthUser, { patient }: AppointmentRow) =>
  patient.user.id === user.id;

/** What a status change means for a move request, if it is one. */
function moveOutcome(
  row: AppointmentRow,
  status: ChangeStatus['status'],
  actor: Actor,
): AppointmentMove | undefined {
  if (!isMoveRequest(row)) return undefined;
  if (status === 'confirmed') return 'accepted';
  if (status === 'cancelled')
    return actor === 'patient' ? 'withdrawn' : 'refused';
  return undefined;
}

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
    private readonly availability: AvailabilityService,
  ) {}

  async getOne(user: AuthUser, id: string) {
    const { row, actor } = await this.findMine(user, id);
    return toView(row, actor);
  }

  getDoctorDashboard(user: AuthUser, query: DashboardQuery) {
    return this.getDashboard({ userId: user.id }, user, 'doctor', query);
  }

  /** The same page for a secretary, for one of the doctors they work for. */
  async getSecretaryDashboard(
    user: AuthUser,
    doctorId: string,
    query: DashboardQuery,
  ) {
    if (!(await this.worksFor(user, doctorId))) {
      throw new NotFoundException('Médecin introuvable');
    }
    return this.getDashboard({ id: doctorId }, user, 'secretary', query);
  }

  /**
   * A doctor's appointments of one day, every request still to answer, and the
   * patients who are waiting now, first arrived first.
   */
  private async getDashboard(
    doctor: Prisma.DoctorProfileWhereInput,
    user: AuthUser,
    role: Actor,
    query: DashboardQuery,
  ) {
    const today = tunisDate(new Date());
    const date = query.date ?? today;
    const onDay = (day: string) => ({
      gte: startOfTunisDay(day),
      lt: startOfTunisDay(day, 1),
    });
    const find = (
      where: Prisma.AppointmentWhereInput,
      first: Prisma.AppointmentOrderByWithRelationInput[] = [],
    ) =>
      this.prisma.appointment.findMany({
        where: { ...where, doctor },
        select: appointmentFields,
        orderBy: [...first, { startsAt: 'asc' }, { createdAt: 'asc' }],
      });
    const [appointments, requests, waiting] = await Promise.all([
      find({
        startsAt: onDay(date),
        status: { notIn: ['pending', 'cancelled', 'rescheduled'] },
      }),
      find({ status: 'pending' }),
      find({ startsAt: onDay(today), status: 'checked_in' }, [
        { checkedInAt: 'asc' },
      ]),
    ]);
    const views = (rows: AppointmentRow[]) =>
      rows.map((row) => toView(row, isPatientOf(user, row) ? 'patient' : role));
    return {
      date,
      appointments: views(appointments),
      requests: views(requests),
      waiting: views(waiting),
    };
  }

  /**
   * A patient's active appointments that haven't ended (soonest first), and
   * the newest of all the others. Only the logged-in patient's own.
   */
  async getPatientAppointments(user: AuthUser) {
    const mine = { patient: { userId: user.id } };
    const upcoming = {
      status: { in: [...ACTIVE_STATUSES] },
      endsAt: { gt: new Date() },
    } satisfies Prisma.AppointmentWhereInput;
    const [upcomingRows, historyRows] = await Promise.all([
      this.prisma.appointment.findMany({
        where: { ...mine, ...upcoming },
        select: appointmentFields,
        orderBy: [{ startsAt: 'asc' }, { createdAt: 'asc' }],
      }),
      this.prisma.appointment.findMany({
        where: { ...mine, NOT: upcoming },
        select: appointmentFields,
        orderBy: [{ startsAt: 'desc' }, { createdAt: 'desc' }],
        take: HISTORY_LIMIT,
      }),
    ]);
    const views = (rows: AppointmentRow[]) =>
      rows.map((row) => toView(row, 'patient'));
    return { upcoming: views(upcomingRows), history: views(historyRows) };
  }

  /**
   * A patient requests a free slot. The appointment starts `pending`; the
   * doctor confirms it with `changeStatus()`.
   */
  async book(user: AuthUser, { doctorId, startsAt }: BookAppointment) {
    const patient = await this.prisma.patientProfile.findUnique({
      where: { userId: user.id },
      select: {
        id: true,
        user: { select: { doctorProfile: { select: { id: true } } } },
      },
    });
    if (!patient) {
      throw new ForbiddenException(
        'Seuls les patients peuvent prendre rendez-vous',
      );
    }
    if (patient.user.doctorProfile?.id === doctorId) {
      throw new ForbiddenException(
        'Vous ne pouvez pas prendre rendez-vous avec vous-même',
      );
    }

    const slots = await this.availability
      .getFreeSlots(doctorId, { from: tunisDate(startsAt), days: 1 })
      .catch((error: unknown) => {
        if (error instanceof NotFoundException) {
          throw new NotFoundException('Médecin introuvable');
        }
        throw error;
      });
    const slot = findSlot(slots, startsAt);
    if (!slot) throw new ConflictException('Ce créneau n’est plus disponible');

    const row = await this.prisma.$transaction(
      async (tx) => {
        // A second request of the same patient waits here until this one is
        // saved, then sees it below: no double booking from a double click.
        await tx.$queryRaw`SELECT id FROM patient_profiles WHERE id = ${patient.id}::uuid FOR UPDATE`;
        const busy = await tx.appointment.findFirst({
          where: {
            patientId: patient.id,
            status: { in: [...ACTIVE_STATUSES] },
            startsAt: { lt: slot.endsAt },
            endsAt: { gt: slot.startsAt },
          },
          select: { id: true },
        });
        if (busy) {
          throw new ConflictException(
            'Vous avez déjà un rendez-vous à cette heure',
          );
        }
        // The slot was free when we looked, but the doctor may have confirmed
        // someone else since. A confirmation locks the doctor's row, so it is
        // either visible here, or it waits and then closes this request.
        // Bookings share the lock: they don't wait for each other.
        await tx.$queryRaw`SELECT id FROM doctor_profiles WHERE id = ${doctorId}::uuid FOR SHARE`;
        const taken = await tx.appointment.findFirst({
          where: {
            doctorId,
            status: { in: [...TAKEN_STATUSES] },
            startsAt: { lt: slot.endsAt },
            endsAt: { gt: slot.startsAt },
          },
          select: { id: true },
        });
        if (taken) {
          throw new ConflictException('Ce créneau n’est plus disponible');
        }
        return tx.appointment.create({
          data: {
            doctorId,
            patientId: patient.id,
            startsAt: slot.startsAt,
            endsAt: slot.endsAt,
          },
          select: appointmentFields,
        });
      },
      // Neon can need a few seconds to wake up.
      { maxWait: 10_000, timeout: 10_000 },
    );

    await this.events.emitAsync(APPOINTMENT_STATUS_CHANGED, {
      appointmentId: row.id,
      status: 'pending',
      actor: 'patient',
      doctorUserId: row.doctor.user.id,
      patientUserId: row.patient.user.id,
    } satisfies AppointmentStatusChanged);
    return toView(row, 'patient');
  }

  async changeStatus(user: AuthUser, id: string, { status }: ChangeStatus) {
    const { row, actor } = await this.findMine(user, id);
    const result = checkTransition(row, status, actor, new Date());
    if (!result.allowed) {
      throw result.reason === 'role'
        ? new ForbiddenException(result.message)
        : new ConflictException(result.message);
    }

    const { updated, closed } = await this.saveStatus(row, status);
    const move = moveOutcome(row, status, actor);
    await this.events.emitAsync(APPOINTMENT_STATUS_CHANGED, {
      appointmentId: id,
      status,
      from: row.status,
      actor,
      ...(move && { move }),
      doctorUserId: row.doctor.user.id,
      patientUserId: row.patient.user.id,
    } satisfies AppointmentStatusChanged);
    await this.tellClosed(closed, actor, row.doctor.user.id);
    return toView(updated, actor);
  }

  /**
   * Moves an appointment to another free time of the same doctor. A patient's
   * request is replaced at once; for a confirmed appointment the patient gets a
   * move request, and the old time stays until the clinic accepts it. A move
   * by the doctor or their secretary is done at once.
   */
  async reschedule(user: AuthUser, id: string, { startsAt }: Reschedule) {
    const { row, actor } = await this.findMine(user, id);
    this.checkMovable(row, actor);
    if (startsAt.getTime() === row.startsAt.getTime()) {
      throw new ConflictException('Le rendez-vous est déjà à cette heure');
    }
    const doctorId = row.doctor.id;
    const slots = await this.availability.getFreeSlots(doctorId, {
      from: tunisDate(startsAt),
      days: 1,
    });
    const slot = findSlot(slots, startsAt);
    if (!slot) throw new ConflictException('Ce créneau n’est plus disponible');

    const byClinic = actor !== 'patient';
    // The old one goes now, unless it's a confirmed time the patient keeps
    // until the clinic accepts the new one.
    const replaceNow = byClinic || row.status === 'pending';
    const { created, closed } = await this.inTransaction(async (tx) => {
      // Two moves of the same appointment wait for each other here, then the
      // second one sees the first below.
      await tx.$queryRaw`SELECT id FROM appointments WHERE id = ${row.id}::uuid FOR UPDATE`;
      // Same lock as booking: no double booking of the patient.
      await tx.$queryRaw`SELECT id FROM patient_profiles WHERE id = ${row.patient.id}::uuid FOR UPDATE`;
      const current = await tx.appointment.findUniqueOrThrow({
        where: { id: row.id },
        select: appointmentFields,
      });
      this.checkMovable(current, actor);

      const overlapping = {
        startsAt: { lt: slot.endsAt },
        endsAt: { gt: slot.startsAt },
      };
      const busy = await tx.appointment.findFirst({
        where: {
          patientId: row.patient.id,
          id: { not: row.id },
          status: { in: [...ACTIVE_STATUSES] },
          ...overlapping,
        },
        select: { id: true },
      });
      if (busy) {
        throw new ConflictException(
          byClinic
            ? 'Le patient a déjà un rendez-vous à cette heure'
            : 'Vous avez déjà un rendez-vous à cette heure',
        );
      }
      // As in booking (request) and confirming (clinic): a confirmation of
      // someone else at this time is either visible here or waits for us.
      if (byClinic) {
        await tx.$queryRaw`SELECT id FROM doctor_profiles WHERE id = ${doctorId}::uuid FOR NO KEY UPDATE`;
      } else {
        await tx.$queryRaw`SELECT id FROM doctor_profiles WHERE id = ${doctorId}::uuid FOR SHARE`;
      }
      const taken = await tx.appointment.findFirst({
        where: {
          doctorId,
          status: { in: [...TAKEN_STATUSES] },
          ...overlapping,
        },
        select: { id: true },
      });
      if (taken)
        throw new ConflictException('Ce créneau n’est plus disponible');

      if (replaceNow) {
        await tx.appointment.update({
          where: { id: row.id, status: current.status },
          data: { status: 'rescheduled' },
        });
      }
      const created = await tx.appointment.create({
        data: {
          doctorId,
          patientId: row.patient.id,
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
          status: byClinic ? 'confirmed' : 'pending',
          rescheduledFromId: row.id,
        },
        select: appointmentFields,
      });
      const closed = byClinic ? await this.closeOtherRequests(tx, created) : [];
      return { created, closed };
    });

    await this.events.emitAsync(APPOINTMENT_STATUS_CHANGED, {
      appointmentId: created.id,
      status: created.status,
      actor,
      move: byClinic ? 'done' : 'requested',
      doctorUserId: row.doctor.user.id,
      patientUserId: row.patient.user.id,
    } satisfies AppointmentStatusChanged);
    await this.tellClosed(closed, actor, row.doctor.user.id);
    return toView(created, actor);
  }

  private checkMovable(row: AppointmentRow, actor: Actor) {
    const problem = rescheduleProblem(movable(row), actor, new Date());
    if (problem) {
      throw problem.reason === 'role'
        ? new ForbiddenException(problem.message)
        : new ConflictException(problem.message);
    }
  }

  /** The requests closed because their time was given to someone else. */
  private async tellClosed(
    closed: { id: string; patient: { userId: string } }[],
    actor: Actor,
    doctorUserId: string,
  ) {
    for (const request of closed) {
      await this.events.emitAsync(APPOINTMENT_STATUS_CHANGED, {
        appointmentId: request.id,
        status: 'cancelled',
        slotTaken: true,
        actor,
        doctorUserId,
        patientUserId: request.patient.userId,
      } satisfies AppointmentStatusChanged);
    }
  }

  /** Neon can need a few seconds to wake up. Overlaps and lost races are 409s. */
  private async inTransaction<T>(
    work: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.$transaction(work, {
        maxWait: 10_000,
        timeout: 10_000,
      });
    } catch (error) {
      if (isOverlapError(error)) {
        throw new ConflictException(
          'Un autre rendez-vous est déjà confirmé à cette heure',
        );
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new ConflictException('Ce rendez-vous vient de changer');
      }
      throw error;
    }
  }

  private saveStatus(row: AppointmentRow, status: ChangeStatus['status']) {
    const moveRequest = isMoveRequest(row);
    return this.inTransaction(async (tx) => {
      if (status === 'confirmed') {
        // Two confirmations of the same doctor wait for each other here.
        // Without this, each could wait for the request the other one closes.
        await tx.$queryRaw`SELECT id FROM doctor_profiles WHERE id = ${row.doctor.id}::uuid FOR NO KEY UPDATE`;
      }
      const updated = await tx.appointment.update({
        // Also matching the old status makes a second, simultaneous change fail.
        where: { id: row.id, status: row.status },
        data: {
          status,
          ...(status === 'checked_in' && { checkedInAt: new Date() }),
          // Both times feed the waiting-room estimate.
          ...(status === 'in_progress' && { startedAt: new Date() }),
          ...(status === 'completed' && { completedAt: new Date() }),
          // A move request that ends without being accepted lets go of the
          // old appointment, which can then be moved again (the link is unique).
          ...(moveRequest &&
            status === 'cancelled' && { rescheduledFromId: null }),
        },
        select: appointmentFields,
      });
      // Cancelled, arrived or absent: a waiting move has nothing left to move.
      if (row.status === 'confirmed') await this.closeWaitingMove(tx, row.id);
      if (status !== 'confirmed') return { updated, closed: [] };
      if (moveRequest) {
        // Accepted: the old time is given up in the same transaction.
        const old = await tx.appointment.updateMany({
          where: { id: row.rescheduledFrom!.id, status: 'confirmed' },
          data: { status: 'rescheduled' },
        });
        if (old.count === 0) {
          throw new ConflictException(
            'Le rendez-vous à déplacer vient de changer',
          );
        }
      }
      return { updated, closed: await this.closeOtherRequests(tx, row) };
    });
  }

  private closeWaitingMove(tx: Prisma.TransactionClient, id: string) {
    return tx.appointment.updateMany({
      where: { rescheduledFromId: id, status: 'pending' },
      data: { status: 'cancelled', rescheduledFromId: null },
    });
  }

  private async worksFor(user: AuthUser, doctorId: string) {
    if (!user.roles.includes('secretary')) return false;
    const link = await this.prisma.doctorSecretary.findUnique({
      where: { doctorId_secretaryId: { doctorId, secretaryId: user.id } },
    });
    return link !== null;
  }

  /**
   * Once a slot is given to one patient, the other requests for that time can
   * never be confirmed. Closing them lets those patients book elsewhere.
   */
  private closeOtherRequests(
    tx: Prisma.TransactionClient,
    row: AppointmentRow,
  ) {
    return tx.appointment.updateManyAndReturn({
      where: {
        doctorId: row.doctor.id,
        status: 'pending',
        startsAt: { lt: row.endsAt },
        endsAt: { gt: row.startsAt },
      },
      // A closed move request lets go of the appointment it would replace.
      data: { status: 'cancelled', rescheduledFromId: null },
      select: { id: true, patient: { select: { userId: true } } },
    });
  }

  /**
   * The appointment, if the user is its doctor, the doctor's secretary or its
   * patient. Anyone else gets the same 404 as for an id that doesn't exist.
   */
  private async findMine(user: AuthUser, id: string) {
    const row = await this.prisma.appointment.findUnique({
      where: { id },
      select: appointmentFields,
    });
    const actor = row && (await this.actorFor(user, row));
    if (!row || !actor) throw new NotFoundException('Rendez-vous introuvable');
    return { row, actor };
  }

  private async actorFor(
    user: AuthUser,
    row: AppointmentRow,
  ): Promise<Actor | undefined> {
    const { id, roles } = user;
    // First, so that a secretary can't confirm their own request.
    if (isPatientOf(user, row)) {
      return roles.includes('patient') ? 'patient' : undefined;
    }
    if (row.doctor.user.id === id && roles.includes('doctor')) return 'doctor';
    if (await this.worksFor(user, row.doctor.id)) return 'secretary';
    return undefined;
  }
}
