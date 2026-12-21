import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { startOfTunisDay, tunisDate } from '../availability/tunis-time.js';
import type { AuthUser } from '../common/current-user.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  dateOnly,
  daysLeft,
  dosesOfDay,
  isDose,
  isFinished,
  isRunningOut,
  toTime,
} from './doses.js';
import type {
  CreateTreatment,
  Intake,
  UpdateUnits,
} from './treatments.schemas.js';

const HOUR_MS = 60 * 60 * 1000;
/** A dose can be marked up to an hour early, and up to a week later. */
const EARLY_MS = HOUR_MS;
const LATE_MS = 7 * 24 * HOUR_MS;
const FINISHED_SHOWN = 20;

const medicineFields = {
  id: true,
  name: true,
  molecule: true,
  dosage: true,
  form: true,
  stock: true,
} as const;

/** Today's intakes come with every treatment. */
const fields = (now: Date) =>
  ({
    id: true,
    name: true,
    dose: true,
    times: true,
    startDate: true,
    endDate: true,
    instructions: true,
    unitsLeft: true,
    unitsPerDose: true,
    refillNoticeAt: true,
    stoppedAt: true,
    createdAt: true,
    patient: { select: { userId: true } },
    medicine: { select: medicineFields },
    intakes: {
      where: {
        scheduledAt: {
          gte: startOfTunisDay(tunisDate(now)),
          lt: startOfTunisDay(tunisDate(now), 1),
        },
      },
      select: { scheduledAt: true, status: true },
    },
  }) satisfies Prisma.TreatmentSelect;

type Row = Prisma.TreatmentGetPayload<{ select: ReturnType<typeof fields> }>;

@Injectable()
export class TreatmentsService {
  constructor(private readonly prisma: PrismaService) {}

  /** The patient's treatments: the ones going on, then the latest finished. */
  async list(user: AuthUser, now = new Date()) {
    const rows = await this.prisma.treatment.findMany({
      where: { patient: { userId: user.id } },
      select: fields(now),
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    const current = rows.filter((row) => !isFinished(row, now));
    const finished = rows
      .filter((row) => isFinished(row, now))
      .reverse()
      .slice(0, FINISHED_SHOWN);
    return {
      today: tunisDate(now),
      current: await Promise.all(current.map((row) => this.view(row, now))),
      finished: await Promise.all(finished.map((row) => this.view(row, now))),
    };
  }

  async create(user: AuthUser, input: CreateTreatment, now = new Date()) {
    const patient = await this.prisma.patientProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!patient) throw new NotFoundException('Profil patient introuvable');
    if (input.medicineId) {
      const known = await this.prisma.medicine.count({
        where: { id: input.medicineId },
      });
      if (!known) throw new NotFoundException('Médicament introuvable');
    }
    const row = await this.prisma.treatment.create({
      data: {
        patientId: patient.id,
        medicineId: input.medicineId,
        name: input.name,
        dose: input.dose,
        times: input.times,
        startDate: new Date(input.startDate),
        endDate: input.endDate ? new Date(input.endDate) : undefined,
        instructions: input.instructions,
        unitsLeft: input.unitsLeft,
        unitsPerDose: input.unitsPerDose,
      },
      select: fields(now),
    });
    return this.view(row, now);
  }

  /** After a refill. A new "running out" notice can be sent later. */
  async updateUnits(
    user: AuthUser,
    id: string,
    { unitsLeft }: UpdateUnits,
    now = new Date(),
  ) {
    await this.findOwn(this.prisma, user, id);
    const row = await this.prisma.treatment.update({
      where: { id },
      data: { unitsLeft, refillNoticeAt: null },
      select: fields(now),
    });
    return this.view(row, now);
  }

  async stop(user: AuthUser, id: string, now = new Date()) {
    await this.findOwn(this.prisma, user, id);
    // Matching `stoppedAt: null` makes a second stop at the same moment fail.
    const { count } = await this.prisma.treatment.updateMany({
      where: { id, stoppedAt: null },
      data: { stoppedAt: now },
    });
    if (!count) throw new ConflictException('Ce traitement est déjà arrêté');
    const row = await this.prisma.treatment.findUniqueOrThrow({
      where: { id },
      select: fields(now),
    });
    return this.view(row, now);
  }

  /**
   * Marks one dose as taken or missed, or takes that back. A taken dose comes
   * off the count of units, and goes back on if the patient changes it.
   */
  async recordIntake(
    user: AuthUser,
    id: string,
    { scheduledAt, status }: Intake,
    now = new Date(),
  ) {
    const row = await this.prisma.$transaction(
      async (tx) => {
        // Two clicks at once wait for each other, so the count stays right.
        await tx.$queryRaw`SELECT id FROM treatments WHERE id = ${id}::uuid FOR UPDATE`;
        const treatment = await this.findOwn(tx, user, id);
        if (treatment.stoppedAt) {
          throw new ConflictException('Ce traitement est arrêté');
        }
        const moment = scheduledAt.getTime();
        if (
          !isDose(treatment, scheduledAt) ||
          moment > now.getTime() + EARLY_MS ||
          moment < now.getTime() - LATE_MS
        ) {
          throw new BadRequestException('Cette prise n’existe pas');
        }

        const where = {
          treatmentId_scheduledAt: { treatmentId: id, scheduledAt },
        };
        const before = await tx.treatmentIntake.findUnique({
          where,
          select: { status: true, unitsTaken: true },
        });
        // Give back what the dose took before, then take what is there now:
        // never more than the units left, so an undo adds nothing extra.
        let { unitsLeft } = treatment;
        let unitsTaken = 0;
        if (unitsLeft !== null) {
          unitsLeft += before?.unitsTaken ?? 0;
          if (status === 'taken') {
            unitsTaken = Math.min(treatment.unitsPerDose, unitsLeft);
            unitsLeft -= unitsTaken;
          }
        }
        if (status === null) {
          if (before) await tx.treatmentIntake.delete({ where });
        } else {
          await tx.treatmentIntake.upsert({
            where,
            create: {
              treatmentId: id,
              scheduledAt,
              status,
              unitsTaken,
              recordedAt: now,
            },
            update: { status, unitsTaken, recordedAt: now },
          });
        }

        const updated = { ...treatment, unitsLeft };
        const notice = !treatment.refillNoticeAt && isRunningOut(updated, now);
        const saved = await tx.treatment.update({
          where: { id },
          data: { unitsLeft, ...(notice && { refillNoticeAt: now }) },
          select: fields(now),
        });
        if (notice) {
          await tx.notification.create({
            data: {
              userId: user.id,
              type: 'treatment_refill',
              content: refillMessage(saved),
            },
          });
        }
        return saved;
      },
      // Neon can need a few seconds to wake up.
      { maxWait: 10_000, timeout: 10_000 },
    );
    return this.view(row, now);
  }

  /** 404 for someone else's treatment, so its existence isn't revealed. */
  private async findOwn(
    db: Prisma.TransactionClient,
    user: AuthUser,
    id: string,
  ) {
    const treatment = await db.treatment.findFirst({
      where: { id, patient: { userId: user.id } },
      select: {
        times: true,
        startDate: true,
        endDate: true,
        stoppedAt: true,
        unitsLeft: true,
        unitsPerDose: true,
        refillNoticeAt: true,
      },
    });
    if (!treatment) throw new NotFoundException('Traitement introuvable');
    return treatment;
  }

  private async view(row: Row, now: Date) {
    const today = tunisDate(now);
    const taken = new Map(
      row.intakes.map((intake) => [
        intake.scheduledAt.getTime(),
        intake.status,
      ]),
    );
    const finished = isFinished(row, now);
    const doses = finished
      ? []
      : dosesOfDay(row, today).map((moment) => ({
          scheduledAt: moment,
          time: toTime(
            (moment.getTime() - startOfTunisDay(today).getTime()) / 60_000,
          ),
          status: taken.get(moment.getTime()) ?? null,
          due: moment.getTime() <= now.getTime() + EARLY_MS,
        }));
    return {
      id: row.id,
      name: row.name,
      dose: row.dose,
      times: row.times.map(toTime),
      startDate: dateOnly(row.startDate),
      endDate: row.endDate && dateOnly(row.endDate),
      instructions: row.instructions,
      unitsLeft: row.unitsLeft,
      unitsPerDose: row.unitsPerDose,
      daysLeft: daysLeft(row),
      runningOut: isRunningOut(row, now),
      stoppedAt: row.stoppedAt,
      finished,
      doses,
      medicine: row.medicine && {
        id: row.medicine.id,
        name: row.medicine.name,
        dosage: row.medicine.dosage,
        form: row.medicine.form,
        stock: row.medicine.stock,
        // Only worth a query when this brand is hard to find.
        alternativesAvailable:
          row.medicine.stock === 'available'
            ? 0
            : await this.prisma.medicine.count({
                where: {
                  molecule: row.medicine.molecule,
                  dosage: row.medicine.dosage,
                  form: row.medicine.form,
                  stock: 'available',
                  id: { not: row.medicine.id },
                },
              }),
      },
    };
  }
}

function refillMessage(row: Row): string {
  const days = daysLeft(row) ?? 0;
  const left =
    days === 0
      ? `Vous n’avez presque plus de ${row.name}.`
      : `Il vous reste environ ${days} jour${days > 1 ? 's' : ''} de ${row.name}.`;
  const stock =
    row.medicine?.stock === 'out_of_stock'
      ? ' Il est en rupture en ce moment : voyez sur CareLink les autres marques de la même molécule, et demandez à votre pharmacien.'
      : '';
  return `${left} Pensez à le renouveler.${stock}`;
}
