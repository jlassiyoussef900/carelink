import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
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
import { type Actor, checkTransition, nextStatuses } from './transitions.js';

const person = { select: { id: true, firstName: true, lastName: true } };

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

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
  ) {}

  async getOne(user: AuthUser, id: string) {
    const { row, actor } = await this.findMine(user, id);
    return toView(row, actor);
  }

  getDoctorDashboard(user: AuthUser, query: DashboardQuery) {
    return this.getDashboard({ userId: user.id }, 'doctor', query);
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
    return this.getDashboard({ id: doctorId }, 'secretary', query);
  }

  /**
   * A doctor's appointments of one day, every request still to answer, and the
   * patients who are waiting now, first arrived first.
   */
  private async getDashboard(
    doctor: Prisma.DoctorProfileWhereInput,
    actor: Actor,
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
      rows.map((row) => toView(row, actor));
    return {
      date,
      appointments: views(appointments),
      requests: views(requests),
      waiting: views(waiting),
    };
  }

  async changeStatus(user: AuthUser, id: string, { status }: ChangeStatus) {
    const { row, actor } = await this.findMine(user, id);
    const result = checkTransition(row, status, actor, new Date());
    if (!result.allowed) {
      throw result.reason === 'role'
        ? new ForbiddenException(result.message)
        : new ConflictException(result.message);
    }

    const updated = await this.saveStatus(row, status);
    await this.events.emitAsync(APPOINTMENT_STATUS_CHANGED, {
      appointmentId: id,
      status,
      actor,
      doctorUserId: row.doctor.user.id,
      patientUserId: row.patient.user.id,
    } satisfies AppointmentStatusChanged);
    return toView(updated, actor);
  }

  private async saveStatus(
    row: AppointmentRow,
    status: ChangeStatus['status'],
  ) {
    try {
      return await this.prisma.appointment.update({
        // Also matching the old status makes a second, simultaneous change fail.
        where: { id: row.id, status: row.status },
        data: {
          status,
          ...(status === 'checked_in' && { checkedInAt: new Date() }),
        },
        select: appointmentFields,
      });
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
    { doctor, patient }: AppointmentRow,
  ): Promise<Actor | undefined> {
    const { id, roles } = user;
    if (doctor.user.id === id && roles.includes('doctor')) return 'doctor';
    if (await this.worksFor(user, doctor.id)) return 'secretary';
    if (patient.user.id === id && roles.includes('patient')) return 'patient';
    return undefined;
  }
}
