import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  startOfTunisDay,
  tunisDate,
  tunisWeekday,
} from '../availability/tunis-time.js';
import type { AuthUser } from '../common/current-user.js';

import { isOverlapError } from '../prisma/errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { NoteInput, TimeOffInput, WeekQuery } from './calendar.schemas.js';

const DAY_MS = 86_400_000;
/** A note is written during or after the consultation. */
const NOTE_STATUSES = ['checked_in', 'in_progress', 'completed', 'no_show'];
/** Statuses that mean the patient still has the appointment. */
const ACTIVE = ['pending', 'confirmed', 'checked_in', 'in_progress'] as const;

const dayOnly = (date: Date) => date.toISOString().slice(0, 10);
const hhmm = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
/** The Monday of the Tunis week that holds this day. */
export function mondayOf(date: string) {
  const weekday = tunisWeekday(startOfTunisDay(date));
  return dayOnly(new Date(Date.parse(date) - (weekday - 1) * DAY_MS));
}

const patientName = {
  select: { user: { select: { firstName: true, lastName: true } } },
};

/**
 * The doctor's own calendar: the week, days off, private notes with their
 * follow-ups, and the list of patients with the minimum information. Only
 * the doctor sees all this; secretaries keep using the appointments board.
 */
@Injectable()
export class CalendarService {
  constructor(private readonly prisma: PrismaService) {}

  async week(user: AuthUser, query: WeekQuery, now = new Date()) {
    const doctor = await this.doctor(user);
    const start = mondayOf(query.week ?? tunisDate(now));
    const end = dayOnly(new Date(Date.parse(start) + 6 * DAY_MS));
    const [hours, timeOff, appointments] = await Promise.all([
      this.prisma.availability.findMany({
        where: { doctorId: doctor.id },
        orderBy: { startMinute: 'asc' },
      }),
      this.prisma.doctorTimeOff.findMany({
        where: {
          doctorId: doctor.id,
          startsOn: { lte: new Date(end) },
          endsOn: { gte: new Date(start) },
        },
      }),
      this.prisma.appointment.findMany({
        where: {
          doctorId: doctor.id,
          status: { notIn: ['cancelled', 'rescheduled'] },
          startsAt: {
            gte: startOfTunisDay(start),
            lt: startOfTunisDay(start, 7),
          },
        },
        select: {
          id: true,
          startsAt: true,
          endsAt: true,
          status: true,
          patient: patientName,
          consultationNote: { select: { followUpOn: true } },
        },
        orderBy: { startsAt: 'asc' },
      }),
    ]);
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = dayOnly(new Date(Date.parse(start) + index * DAY_MS));
      const weekday = index + 1;
      const off = timeOff.find(
        (period) =>
          dayOnly(period.startsOn) <= date && date <= dayOnly(period.endsOn),
      );
      return {
        date,
        weekday,
        dayOff: off ? { id: off.id, reason: off.reason } : null,
        hours: hours
          .filter((row) => row.weekday === weekday)
          .map((row) => ({
            start: hhmm(row.startMinute),
            end: hhmm(row.endMinute),
          })),
        appointments: appointments
          .filter((row) => tunisDate(row.startsAt) === date)
          .map(({ patient, consultationNote, ...row }) => ({
            ...row,
            patient: patient.user,
            hasNote: consultationNote !== null,
            canWriteNote: NOTE_STATUSES.includes(row.status),
          })),
      };
    });
    return {
      weekStart: start,
      previousWeek: dayOnly(new Date(Date.parse(start) - 7 * DAY_MS)),
      nextWeek: dayOnly(new Date(Date.parse(start) + 7 * DAY_MS)),
      days,
    };
  }

  /** Days off from today on. */
  async timeOff(user: AuthUser, now = new Date()) {
    const doctor = await this.doctor(user);
    return this.prisma.doctorTimeOff.findMany({
      where: { doctorId: doctor.id, endsOn: { gte: new Date(tunisDate(now)) } },
      select: { id: true, startsOn: true, endsOn: true, reason: true },
      orderBy: { startsOn: 'asc' },
    });
  }

  /**
   * A period off. Patients can't book it any more; appointments already there
   * stay, and their number is given back so the doctor can move them.
   */
  async addTimeOff(user: AuthUser, input: TimeOffInput, now = new Date()) {
    const doctor = await this.doctor(user);
    if (input.startsOn < tunisDate(now)) {
      throw new BadRequestException(
        'Un congé ne peut pas commencer dans le passé',
      );
    }
    if (Date.parse(input.endsOn) - Date.parse(input.startsOn) > 365 * DAY_MS) {
      throw new BadRequestException('Un congé dure au plus un an');
    }
    try {
      const created = await this.prisma.$transaction((tx) =>
        tx.doctorTimeOff.create({
          data: {
            doctorId: doctor.id,
            startsOn: new Date(input.startsOn),
            endsOn: new Date(input.endsOn),
            reason: input.reason,
          },
          select: { id: true, startsOn: true, endsOn: true, reason: true },
        }),
      );
      const appointmentsDuring = await this.prisma.appointment.count({
        where: {
          doctorId: doctor.id,
          status: { in: ['pending', 'confirmed'] },
          startsAt: {
            gte: startOfTunisDay(input.startsOn),
            lt: startOfTunisDay(input.endsOn, 1),
          },
        },
      });
      return { ...created, appointmentsDuring };
    } catch (error) {
      if (isOverlapError(error)) {
        throw new ConflictException('Ces jours sont déjà dans un autre congé');
      }
      throw error;
    }
  }

  async removeTimeOff(user: AuthUser, id: string) {
    const doctor = await this.doctor(user);
    const { count } = await this.prisma.doctorTimeOff.deleteMany({
      where: { id, doctorId: doctor.id },
    });
    if (count === 0) throw new NotFoundException('Congé introuvable');
  }

  async note(user: AuthUser, appointmentId: string) {
    const appointment = await this.ownAppointment(user, appointmentId);
    return {
      appointment: this.appointmentView(appointment),
      note: appointment.consultationNote,
    };
  }

  /** Writes or changes the private note of one of the doctor's appointments. */
  async saveNote(user: AuthUser, appointmentId: string, input: NoteInput) {
    const appointment = await this.ownAppointment(user, appointmentId);
    if (!NOTE_STATUSES.includes(appointment.status)) {
      throw new ConflictException(
        'Une note s’écrit une fois le patient arrivé, pendant ou après la consultation',
      );
    }
    const followUpOn =
      input.followUpOn === undefined
        ? (appointment.consultationNote?.followUpOn ?? null)
        : input.followUpOn && new Date(input.followUpOn);
    if (followUpOn && dayOnly(followUpOn) < tunisDate(appointment.startsAt)) {
      throw new BadRequestException('Le suivi est avant la consultation');
    }
    const followUpDoneAt = !followUpOn
      ? null
      : input.followUpDone === undefined
        ? (appointment.consultationNote?.followUpDoneAt ?? null)
        : input.followUpDone
          ? (appointment.consultationNote?.followUpDoneAt ?? new Date())
          : null;
    const data = { text: input.text, followUpOn, followUpDoneAt };
    const note = await this.prisma.consultationNote.upsert({
      where: { appointmentId },
      create: { appointmentId, doctorId: appointment.doctorId, ...data },
      update: data,
    });
    return { appointment: this.appointmentView(appointment), note };
  }

  /** Follow-ups not done yet, soonest first. */
  async followUps(user: AuthUser) {
    const doctor = await this.doctor(user);
    const notes = await this.prisma.consultationNote.findMany({
      where: {
        doctorId: doctor.id,
        followUpOn: { not: null },
        followUpDoneAt: null,
      },
      select: {
        appointmentId: true,
        text: true,
        followUpOn: true,
        appointment: { select: { startsAt: true, patient: patientName } },
      },
      orderBy: { followUpOn: 'asc' },
    });
    return notes.map(({ appointment, ...note }) => ({
      ...note,
      consultationOn: appointment.startsAt,
      patient: appointment.patient.user,
    }));
  }

  /**
   * The doctor's patients with the minimum information: name, number of
   * consultations, the last one and the next appointment. Nothing else.
   */
  async patients(user: AuthUser, now = new Date()) {
    const doctor = await this.doctor(user);
    const rows = await this.prisma.appointment.findMany({
      where: {
        doctorId: doctor.id,
        status: { notIn: ['cancelled', 'rescheduled'] },
      },
      select: {
        patientId: true,
        status: true,
        startsAt: true,
        patient: patientName,
      },
      orderBy: { startsAt: 'asc' },
    });
    const byPatient = new Map<
      string,
      {
        id: string;
        firstName: string;
        lastName: string;
        consultations: number;
        lastConsultation: Date | null;
        nextAppointment: Date | null;
      }
    >();
    for (const row of rows) {
      const patient = byPatient.get(row.patientId) ?? {
        id: row.patientId,
        ...row.patient.user,
        consultations: 0,
        lastConsultation: null,
        nextAppointment: null,
      };
      if (row.status === 'completed') {
        patient.consultations += 1;
        patient.lastConsultation = row.startsAt;
      }
      if (
        // Still to come, or the patient is here right now.
        (ACTIVE as readonly string[]).includes(row.status) &&
        (row.startsAt >= now ||
          row.status === 'checked_in' ||
          row.status === 'in_progress') &&
        !patient.nextAppointment
      ) {
        patient.nextAppointment = row.startsAt;
      }
      byPatient.set(row.patientId, patient);
    }
    return [...byPatient.values()].sort(
      (a, b) =>
        a.lastName.localeCompare(b.lastName, 'fr') ||
        a.firstName.localeCompare(b.firstName, 'fr'),
    );
  }

  private appointmentView(appointment: {
    id: string;
    startsAt: Date;
    endsAt: Date;
    status: string;
    patient: { user: { firstName: string; lastName: string } };
  }) {
    return {
      id: appointment.id,
      startsAt: appointment.startsAt,
      endsAt: appointment.endsAt,
      status: appointment.status,
      patient: appointment.patient.user,
    };
  }

  /** 404 unless it is one of this doctor's appointments. */
  private async ownAppointment(user: AuthUser, id: string) {
    const doctor = await this.doctor(user);
    const appointment = await this.prisma.appointment.findFirst({
      where: { id, doctorId: doctor.id },
      select: {
        id: true,
        doctorId: true,
        startsAt: true,
        endsAt: true,
        status: true,
        patient: patientName,
        consultationNote: true,
      },
    });
    if (!appointment) throw new NotFoundException('Rendez-vous introuvable');
    return appointment;
  }

  private async doctor(user: AuthUser) {
    const doctor = await this.prisma.doctorProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!doctor) throw new NotFoundException('Profil médecin introuvable');
    return doctor;
  }
}
