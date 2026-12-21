import { Injectable } from '@nestjs/common';
import { startOfTunisDay, tunisDate } from '../availability/tunis-time.js';
import type { AuthUser } from '../common/current-user.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { consultationMinutes, waitMinutes } from './estimate.js';

type Db = Prisma.TransactionClient;

/** Today, in Tunis. */
export function today(now: Date) {
  const day = tunisDate(now);
  return { gte: startOfTunisDay(day), lt: startOfTunisDay(day, 1) };
}

/**
 * The doctor's waiting room today: checked in, first arrived first. The same
 * order as the waiting list of the doctor and the secretary.
 */
export function queueOf(db: Db, doctorId: string, now: Date) {
  return db.appointment.findMany({
    where: { doctorId, status: 'checked_in', startsAt: today(now) },
    select: { id: true, startsAt: true, endsAt: true, patientId: true },
    orderBy: [
      { checkedInAt: 'asc' },
      { startsAt: 'asc' },
      { createdAt: 'asc' },
    ],
  });
}

const doctorName = {
  select: { id: true, user: { select: { firstName: true, lastName: true } } },
};

@Injectable()
export class WaitingRoomService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Where the patient is in each waiting room of today. Other patients are
   * only counted, never named.
   */
  async forPatient(user: AuthUser, now = new Date()) {
    const mine = await this.prisma.appointment.findMany({
      where: {
        patient: { userId: user.id },
        status: { in: ['checked_in', 'in_progress'] },
        startsAt: today(now),
      },
      select: {
        id: true,
        status: true,
        startsAt: true,
        checkedInAt: true,
        doctor: doctorName,
      },
      orderBy: { startsAt: 'asc' },
    });
    const items = await Promise.all(
      mine.map(async ({ doctor, ...appointment }) => {
        const base = {
          appointmentId: appointment.id,
          startsAt: appointment.startsAt,
          checkedInAt: appointment.checkedInAt,
          doctor: {
            id: doctor.id,
            firstName: doctor.user.firstName,
            lastName: doctor.user.lastName,
          },
        };
        if (appointment.status === 'in_progress') {
          return { ...base, yourTurn: true as const };
        }
        return {
          ...base,
          yourTurn: false as const,
          ...(await this.place(doctor.id, appointment.id, now)),
        };
      }),
    );
    return { items };
  }

  /** Position, people ahead, and the estimate, for one appointment. */
  private async place(doctorId: string, appointmentId: string, now: Date) {
    const [queue, running, done] = await Promise.all([
      queueOf(this.prisma, doctorId, now),
      this.prisma.appointment.findFirst({
        // Only today's: one left open on an earlier day says nothing about now.
        where: { doctorId, status: 'in_progress', startedAt: today(now) },
        select: { startedAt: true },
        orderBy: { startedAt: 'desc' },
      }),
      this.prisma.appointment.findMany({
        where: {
          doctorId,
          status: 'completed',
          completedAt: today(now),
          startedAt: { not: null },
        },
        select: { startedAt: true, completedAt: true },
      }),
    ]);
    const ahead = Math.max(
      queue.findIndex((row) => row.id === appointmentId),
      0,
    );
    const { minutes, basis } = consultationMinutes(
      done.map((row) => ({
        startedAt: row.startedAt!,
        completedAt: row.completedAt!,
      })),
      queue,
    );
    return {
      position: ahead + 1,
      ahead,
      waitingTotal: queue.length,
      consultationRunning: Boolean(running),
      estimate: {
        minutes: waitMinutes({
          ahead,
          perConsultation: minutes,
          runningSince: running?.startedAt ?? null,
          now,
        }),
        perConsultation: Math.round(minutes),
        basis,
      },
    };
  }
}
