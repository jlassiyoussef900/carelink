import { Injectable } from '@nestjs/common';
import { startOfTunisDay, tunisDate } from '../availability/tunis-time.js';
import type { AuthUser } from '../common/current-user.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { WeekQuery } from './calendar.schemas.js';
import { mondayOf } from './calendar.service.js';

const DAY_MS = 86_400_000;
const dayOnly = (date: Date) => date.toISOString().slice(0, 10);
const hhmm = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/**
 * The week of every doctor a secretary works for, side by side. A secretary
 * sees what the front desk needs: hours, days off (without the reason),
 * and the appointments with the patient's name and status. Never the
 * doctor's notes, follow-ups or anything from the medical record.
 */
@Injectable()
export class SecretaryCalendarService {
  constructor(private readonly prisma: PrismaService) {}

  async week(user: AuthUser, query: WeekQuery, now = new Date()) {
    const start = mondayOf(query.week ?? tunisDate(now));
    const end = dayOnly(new Date(Date.parse(start) + 6 * DAY_MS));
    const links = await this.prisma.doctorSecretary.findMany({
      where: { secretaryId: user.id },
      select: {
        doctor: {
          select: {
            id: true,
            specialty: { select: { id: true, name: true } },
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    const doctors = links.map(({ doctor: { user: name, ...doctor } }) => ({
      ...doctor,
      ...name,
    }));
    const doctorIds = doctors.map(({ id }) => id);
    const [hours, timeOff, appointments] = await Promise.all([
      this.prisma.availability.findMany({
        where: { doctorId: { in: doctorIds } },
        orderBy: { startMinute: 'asc' },
      }),
      this.prisma.doctorTimeOff.findMany({
        where: {
          doctorId: { in: doctorIds },
          startsOn: { lte: new Date(end) },
          endsOn: { gte: new Date(start) },
        },
        select: { doctorId: true, startsOn: true, endsOn: true },
      }),
      this.prisma.appointment.findMany({
        where: {
          doctorId: { in: doctorIds },
          status: { notIn: ['cancelled', 'rescheduled'] },
          startsAt: {
            gte: startOfTunisDay(start),
            lt: startOfTunisDay(start, 7),
          },
        },
        select: {
          id: true,
          doctorId: true,
          startsAt: true,
          endsAt: true,
          status: true,
          patient: {
            select: { user: { select: { firstName: true, lastName: true } } },
          },
        },
        orderBy: [{ startsAt: 'asc' }, { createdAt: 'asc' }],
      }),
    ]);
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = dayOnly(new Date(Date.parse(start) + index * DAY_MS));
      const weekday = index + 1;
      return {
        date,
        weekday,
        doctors: doctorIds.map((doctorId) => ({
          doctorId,
          dayOff: timeOff.some(
            (period) =>
              period.doctorId === doctorId &&
              dayOnly(period.startsOn) <= date &&
              date <= dayOnly(period.endsOn),
          ),
          hours: hours
            .filter(
              (row) => row.doctorId === doctorId && row.weekday === weekday,
            )
            .map((row) => ({
              start: hhmm(row.startMinute),
              end: hhmm(row.endMinute),
            })),
        })),
        appointments: appointments
          .filter((row) => tunisDate(row.startsAt) === date)
          .map(({ patient, ...row }) => ({ ...row, patient: patient.user })),
      };
    });
    return {
      weekStart: start,
      previousWeek: dayOnly(new Date(Date.parse(start) - 7 * DAY_MS)),
      nextWeek: dayOnly(new Date(Date.parse(start) + 7 * DAY_MS)),
      doctors,
      days,
    };
  }
}
