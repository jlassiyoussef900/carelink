import { Injectable, Logger, type INestApplication } from '@nestjs/common';
import { startOfTunisDay, tunisDate } from '../availability/tunis-time.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { dosesOfDay } from './doses.js';

/** A dose is reminded during this time after it, if nothing was said about it. */
const REMIND_WITHIN_MS = 30 * 60 * 1000;
const EVERY_MS = 60 * 1000;

/** Sends "time to take your medicine" notifications. */
@Injectable()
export class TreatmentReminders {
  constructor(private readonly prisma: PrismaService) {}

  /** Sends the reminders due at `now`. Returns how many were sent. */
  async sendDue(now: Date): Promise<number> {
    const today = tunisDate(now);
    const day = new Date(today);
    const rows = await this.prisma.treatment.findMany({
      where: {
        stoppedAt: null,
        startDate: { lte: day },
        OR: [{ endDate: null }, { endDate: { gte: day } }],
      },
      select: {
        id: true,
        name: true,
        dose: true,
        times: true,
        startDate: true,
        endDate: true,
        stoppedAt: true,
        unitsLeft: true,
        unitsPerDose: true,
        remindedUntil: true,
        patient: { select: { userId: true } },
        intakes: {
          where: { scheduledAt: { gte: startOfTunisDay(today) } },
          select: { scheduledAt: true },
        },
      },
    });

    let sent = 0;
    for (const row of rows) {
      const due = dosesOfDay(row, today)
        .filter(
          (dose) =>
            dose <= now && now.getTime() - dose.getTime() < REMIND_WITHIN_MS,
        )
        .at(-1);
      if (!due || (row.remindedUntil && row.remindedUntil >= due)) continue;
      if (
        row.intakes.some(
          (intake) => intake.scheduledAt.getTime() === due.getTime(),
        )
      ) {
        continue;
      }
      const reminded = await this.prisma.$transaction(async (tx) => {
        // Only one run can move `remindedUntil` forward, so one notice is sent.
        const { count } = await tx.treatment.updateMany({
          where: {
            id: row.id,
            OR: [{ remindedUntil: null }, { remindedUntil: { lt: due } }],
          },
          data: { remindedUntil: due },
        });
        if (count) {
          await tx.notification.create({
            data: {
              userId: row.patient.userId,
              type: 'treatment_reminder',
              content: `C’est l’heure de prendre ${row.name} : ${row.dose}.`,
            },
          });
        }
        return count;
      });
      sent += reminded;
    }
    return sent;
  }
}

/** Checks for reminders every minute while the API runs. Not in tests. */
export function startTreatmentReminders(app: INestApplication) {
  const reminders = app.get(TreatmentReminders);
  const logger = new Logger(TreatmentReminders.name);
  const timer = setInterval(() => {
    reminders
      .sendDue(new Date())
      .catch((error: unknown) => logger.error('Reminders failed', error));
  }, EVERY_MS);
  timer.unref();
}
