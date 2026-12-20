import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../common/current-user.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

type Db = Prisma.TransactionClient;

/** At most this many waiting alerts per patient (SA-1). */
export const MAX_ALERTS = 20;
/** A pharmacy that saves one of these has the medicine (SA-3). */
export const IN_STOCK = ['available', 'low'] as const;
// Neon can need a few seconds to wake up.
const TX = { maxWait: 10_000, timeout: 10_000 };

const medicineFields = {
  select: { id: true, name: true, molecule: true, dosage: true, form: true },
};

/**
 * Sends the `stock_back` notices of a medicine a pharmacy now has, and ends
 * those alerts (SA-3, SA-4). Call it in the transaction that saves the stock:
 * `DELETE ... RETURNING` gives each alert to one transaction only, so two
 * pharmacies saving at the same moment can't send the same notice twice.
 * The text never advises a medicine, a brand or a dose (SA-6).
 */
export async function sendStockBack(
  db: Db,
  medicineId: string,
  pharmacy: { name: string; city: string },
) {
  const ended = await db.$queryRaw<{ user_id: string }[]>`
    DELETE FROM stock_alerts a
    USING patient_profiles p
    WHERE a.medicine_id = ${medicineId}::uuid AND p.id = a.patient_id
    RETURNING p.user_id`;
  if (ended.length === 0) return 0;
  const medicine = await db.medicine.findUniqueOrThrow({
    where: { id: medicineId },
    select: { name: true, dosage: true },
  });
  await db.notification.createMany({
    data: ended.map(({ user_id }) => ({
      userId: user_id,
      medicineId,
      type: 'stock_back' as const,
      content: `${medicine.name} ${medicine.dosage} est de nouveau disponible : ${pharmacy.name}, ${pharmacy.city}. Appelez avant de vous déplacer.`,
    })),
  });
  return ended.length;
}

/**
 * "Me prévenir quand il revient": a patient waits for a medicine that no
 * pharmacy of CareLink has. Only the patient sees their alerts (SA-5).
 */
@Injectable()
export class StockAlertsService {
  constructor(private readonly prisma: PrismaService) {}

  /** The alerts still waiting, newest first. */
  async list(user: AuthUser) {
    const patientId = await this.patientId(this.prisma, user);
    return this.prisma.stockAlert.findMany({
      where: { patientId },
      select: { createdAt: true, medicine: medicineFields },
      orderBy: [{ createdAt: 'desc' }, { medicineId: 'asc' }],
    });
  }

  async add(user: AuthUser, medicineId: string) {
    await this.prisma.$transaction(async (db) => {
      const patientId = await this.patientId(db, user);
      // One request of this patient at a time, so the limit holds.
      await db.$queryRaw`SELECT id FROM patient_profiles WHERE id = ${patientId}::uuid FOR UPDATE`;
      const medicine = await db.medicine.findUnique({
        where: { id: medicineId },
        select: { id: true },
      });
      if (!medicine) throw new NotFoundException('Médicament introuvable');
      const existing = await db.stockAlert.findUnique({
        where: { patientId_medicineId: { patientId, medicineId } },
        select: { createdAt: true },
      });
      if (existing) return;
      const inStock = await db.pharmacyStock.count({
        where: { medicineId, status: { in: [...IN_STOCK] } },
      });
      if (inStock > 0) {
        throw new ConflictException(
          'Une pharmacie a déjà ce médicament : voyez où le trouver',
        );
      }
      const waiting = await db.stockAlert.count({ where: { patientId } });
      if (waiting >= MAX_ALERTS) {
        throw new ConflictException(
          `Vous attendez déjà ${MAX_ALERTS} médicaments : arrêtez une alerte d’abord`,
        );
      }
      await db.stockAlert.create({ data: { patientId, medicineId } });
    }, TX);
  }

  async remove(user: AuthUser, medicineId: string) {
    const patientId = await this.patientId(this.prisma, user);
    await this.prisma.stockAlert.deleteMany({
      where: { patientId, medicineId },
    });
  }

  private async patientId(db: Db, user: AuthUser) {
    const patient = await db.patientProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!patient) throw new ForbiddenException('Profil patient introuvable');
    return patient.id;
  }
}
