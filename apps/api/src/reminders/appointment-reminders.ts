import { Injectable, Logger, type INestApplication } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { dayText, timeText } from './when.js';

const HOUR = 60 * 60 * 1000;
/** The reminder of the day before, and the one on the day. */
export const DAY_BEFORE_MS = 24 * HOUR;
export const SOON_MS = 2 * HOUR;
const EVERY_MS = 60 * 1000;

/** Reminds patients of their confirmed appointments: 24 hours and 2 hours before. */
@Injectable()
export class AppointmentReminders {
  constructor(private readonly prisma: PrismaService) {}

  /** Sends the reminders due at `now`. Returns how many were sent. */
  async sendDue(now: Date): Promise<number> {
    const rows = await this.prisma.appointment.findMany({
      where: {
        status: 'confirmed',
        startsAt: { gt: now, lte: new Date(now.getTime() + DAY_BEFORE_MS) },
        OR: [{ remindedDayAt: null }, { remindedSoonAt: null }],
      },
      select: {
        id: true,
        startsAt: true,
        remindedDayAt: true,
        remindedSoonAt: true,
        patient: { select: { userId: true } },
        doctor: { select: { user: { select: { lastName: true } } } },
      },
    });
    let sent = 0;
    for (const row of rows) {
      const soon = row.startsAt.getTime() - now.getTime() <= SOON_MS;
      // Close to the time, only the reminder of the day: no two notices at once.
      if (soon ? row.remindedSoonAt : row.remindedDayAt) continue;
      const doctor = `le Dr ${row.doctor.user.lastName}`;
      const content = soon
        ? `Rappel : votre rendez-vous avec ${doctor} est aujourd’hui à ${timeText(row.startsAt)}.`
        : `Rappel : rendez-vous avec ${doctor} le ${dayText(row.startsAt)}. Si vous ne pouvez pas venir, annulez-le pour libérer la place.`;
      sent += await this.prisma.$transaction(async (tx) => {
        // Only one run can set the date, so only one notice goes out.
        const { count } = await tx.appointment.updateMany({
          where: {
            id: row.id,
            status: 'confirmed',
            ...(soon ? { remindedSoonAt: null } : { remindedDayAt: null }),
          },
          data: soon
            ? { remindedSoonAt: now, remindedDayAt: row.remindedDayAt ?? now }
            : { remindedDayAt: now },
        });
        if (count) {
          await tx.notification.create({
            data: {
              userId: row.patient.userId,
              appointmentId: row.id,
              type: 'appointment_reminder',
              content,
            },
          });
        }
        return count;
      });
    }
    return sent;
  }
}

/** Checks for reminders every minute while the API runs. Not in tests. */
export function startAppointmentReminders(app: INestApplication) {
  const reminders = app.get(AppointmentReminders);
  const logger = new Logger(AppointmentReminders.name);
  const timer = setInterval(() => {
    reminders
      .sendDue(new Date())
      .catch((error: unknown) => logger.error('Reminders failed', error));
  }, EVERY_MS);
  timer.unref();
}
