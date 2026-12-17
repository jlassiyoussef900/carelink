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
import { Prisma } from '../generated/prisma/client.js';
import { isOverlapError } from '../prisma/errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  APPOINTMENT_STATUS_CHANGED,
  type AppointmentStatusChanged,
} from './appointment-events.js';
import type { ChangeStatus, DashboardQuery } from './appointments.schemas.js';
import { ACTIVE_STATUSES, type BookAppointment, findSlot } from './booking.js';
import { type Actor, checkTransition, nextStatuses } from './transitions.js';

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
} satisfies Prisma.AppointmentSelect;

type AppointmentRow = Prisma.AppointmentGetPayload<{
  select: typeof appointmentFields;
}>;

/** What the API answers. `nextStatuses` depends on who is asking, and when. */
function toView(row: AppointmentRow, actor: Actor) {
  const { doctor, patient, ...appointment } = row;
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
    nextStatuses: nextStatuses(row, actor, new Date()),
  };
}

/** On your own appointment you are the patient, whatever your job is. */
const isPatientOf = (user: AuthUser, { patient }: AppointmentRow) =>
  patient.user.id === user.id;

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
      throw new NotFoundException('Doctor not found');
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
    const doctorUserId = row.doctor.user.id;
    await this.events.emitAsync(APPOINTMENT_STATUS_CHANGED, {
      appointmentId: id,
      status,
      actor,
      doctorUserId,
      patientUserId: row.patient.user.id,
    } satisfies AppointmentStatusChanged);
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
    return toView(updated, actor);
  }

  private async saveStatus(
    row: AppointmentRow,
    status: ChangeStatus['status'],
  ) {
    const save = (db: Prisma.TransactionClient) =>
      db.appointment.update({
        // Also matching the old status makes a second, simultaneous change fail.
        where: { id: row.id, status: row.status },
        data: {
          status,
          ...(status === 'checked_in' && { checkedInAt: new Date() }),
        },
        select: appointmentFields,
      });
    try {
      if (status !== 'confirmed') {
        return { updated: await save(this.prisma), closed: [] };
      }
      return await this.prisma.$transaction(
        async (tx) => {
          // Two confirmations of the same doctor wait for each other here.
          // Without this, each could wait for the request the other one closes.
          await tx.$queryRaw`SELECT id FROM doctor_profiles WHERE id = ${row.doctor.id}::uuid FOR NO KEY UPDATE`;
          const updated = await save(tx);
          return { updated, closed: await this.closeOtherRequests(tx, row) };
        },
        // Neon can need a few seconds to wake up.
        { maxWait: 10_000, timeout: 10_000 },
      );
    } catch (error) {
      if (isOverlapError(error)) {
        throw new ConflictException(
          'Another appointment is already confirmed at this time',
        );
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new ConflictException('This appointment was just changed');
      }
      throw error;
    }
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
      data: { status: 'cancelled' },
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
    if (!row || !actor) throw new NotFoundException('Appointment not found');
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
