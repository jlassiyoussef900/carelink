import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { startOfTunisDay } from '../availability/tunis-time.js';
import type { AuthUser } from '../common/current-user.js';
import { escapeLike, PAGE_SIZE } from '../doctors/doctor-search.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PasswordService } from '../auth/password.service.js';
import { isOverlapError, isUniqueError } from '../prisma/errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { sendStockBack } from '../stock-alerts/stock-alerts.service.js';
import { DUTY_WINDOW_MS, openState, toTime, tunisClock } from './opening.js';
import type {
  CreatePharmacy,
  DutyInput,
  HoursInput,
  PharmacistInput,
  SearchPharmacies,
  StockInput,
} from './pharmacies.schemas.js';

type Db = Prisma.TransactionClient;

/** How far ahead a duty can be planned, and how far ahead the public sees them. */
const DUTY_MAX_DAYS = 90;
const DUTIES_SHOWN_DAYS = 14;
const MINUTE_MS = 60_000;
// Neon can need a few seconds to wake up.
const TX = { maxWait: 10_000, timeout: 10_000 };

const NOT_FOUND = 'Pharmacie introuvable';

const cityFields = { select: { id: true, name: true, governorate: true } };
const baseFields = {
  id: true,
  name: true,
  address: true,
  phone: true,
  city: cityFields,
} satisfies Prisma.PharmacySelect;
const medicineFields = {
  select: { id: true, name: true, molecule: true, dosage: true, form: true },
};

@Injectable()
export class PharmaciesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
  ) {}

  /** Public search: name, city, open now, on duty, has a medicine. 20 per page. */
  async search(query: SearchPharmacies, now = new Date()) {
    const { weekday, minute } = tunisClock(now);
    const soon = new Date(now.getTime() + DUTY_WINDOW_MS);
    const and: Prisma.PharmacyWhereInput[] = query.q.map((word) => ({
      name: { contains: escapeLike(word), mode: 'insensitive' },
    }));
    if (query.cityId) and.push({ cityId: query.cityId });
    if (query.open) {
      and.push({
        OR: [
          {
            hours: {
              some: {
                weekday,
                opensAt: { lte: minute },
                closesAt: { gt: minute },
              },
            },
          },
          {
            duties: {
              some: { startsAt: { lte: now }, endsAt: { gt: now } },
            },
          },
        ],
      });
    }
    if (query.duty) {
      and.push({
        duties: { some: { startsAt: { lt: soon }, endsAt: { gt: now } } },
      });
    }
    if (query.medicineId) {
      and.push({
        stock: {
          some: {
            medicineId: query.medicineId,
            status: { in: ['available', 'low'] },
          },
        },
      });
    }
    const where: Prisma.PharmacyWhereInput = { AND: and };
    const [rows, total] = await Promise.all([
      this.prisma.pharmacy.findMany({
        where,
        select: {
          ...baseFields,
          // Every day: a night goes on into the next day's hours.
          hours: true,
          duties: {
            where: { startsAt: { lt: soon }, endsAt: { gt: now } },
            select: { startsAt: true, endsAt: true },
          },
          stock: query.medicineId
            ? {
                where: { medicineId: query.medicineId },
                select: { status: true, updatedAt: true },
              }
            : false,
        },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      this.prisma.pharmacy.count({ where }),
    ]);
    const items = rows.map(({ hours, duties, stock, ...pharmacy }) => ({
      ...pharmacy,
      ...openState(hours, duties, now),
      ...(stock ? { stock: stock[0] ?? null } : {}),
    }));
    return { items, total, page: query.page, pageSize: PAGE_SIZE };
  }

  /** Public page of one pharmacy: the week's hours and the coming duties. */
  async findOne(id: string, now = new Date()) {
    const pharmacy = await this.prisma.pharmacy.findUnique({
      where: { id },
      select: {
        ...baseFields,
        hours: { orderBy: [{ weekday: 'asc' }, { opensAt: 'asc' }] },
        duties: this.dutiesFrom(now),
      },
    });
    if (!pharmacy) throw new NotFoundException(NOT_FOUND);
    return this.view(pharmacy, now);
  }

  /** The pharmacies this pharmacist works in. */
  mine(user: AuthUser) {
    return this.prisma.pharmacy.findMany({
      where: { staff: { some: { userId: user.id } } },
      select: baseFields,
      orderBy: { name: 'asc' },
    });
  }

  /** Everything a pharmacist of this pharmacy manages, with its stock. */
  async manage(user: AuthUser, id: string, now = new Date()) {
    const pharmacy = await this.prisma.pharmacy.findFirst({
      where: { id, staff: { some: { userId: user.id } } },
      select: {
        ...baseFields,
        hours: { orderBy: [{ weekday: 'asc' }, { opensAt: 'asc' }] },
        duties: this.dutiesFrom(now, DUTY_MAX_DAYS),
        stock: {
          select: { status: true, updatedAt: true, medicine: medicineFields },
          orderBy: [{ medicine: { name: 'asc' } }, { medicineId: 'asc' }],
        },
      },
    });
    if (!pharmacy) throw new NotFoundException(NOT_FOUND);
    const { stock, ...rest } = pharmacy;
    return { ...this.view(rest, now), stock };
  }

  /** Replaces the whole week of opening hours. */
  async setHours(user: AuthUser, id: string, { hours }: HoursInput) {
    await this.prisma.$transaction(async (db) => {
      await this.assertStaff(db, user, id, true);
      await db.pharmacyHours.deleteMany({ where: { pharmacyId: id } });
      await db.pharmacyHours.createMany({
        data: hours.map((row) => ({ ...row, pharmacyId: id })),
      });
    });
    return this.manage(user, id);
  }

  async addDuty(
    user: AuthUser,
    id: string,
    { date, from, to }: DutyInput,
    now = new Date(),
  ) {
    const day = startOfTunisDay(date);
    const startsAt = new Date(day.getTime() + from * MINUTE_MS);
    const endMinute = to > from ? to : to + 24 * 60;
    const endsAt = new Date(day.getTime() + endMinute * MINUTE_MS);
    if (endsAt <= now) {
      throw new BadRequestException('Cette garde est déjà passée');
    }
    if (startsAt.getTime() > now.getTime() + DUTY_MAX_DAYS * 86_400_000) {
      throw new BadRequestException(
        `Une garde se prévoit au plus ${DUTY_MAX_DAYS} jours à l’avance`,
      );
    }
    try {
      return await this.prisma.$transaction(async (db) => {
        await this.assertStaff(db, user, id);
        const duty = await db.pharmacyDuty.create({
          data: { pharmacyId: id, startsAt, endsAt },
          select: { id: true, startsAt: true, endsAt: true },
        });
        return duty;
      });
    } catch (error) {
      if (isOverlapError(error)) {
        throw new ConflictException(
          'Cette garde chevauche une garde déjà prévue',
        );
      }
      throw error;
    }
  }

  async removeDuty(user: AuthUser, id: string, dutyId: string) {
    await this.assertStaff(this.prisma, user, id);
    const { count } = await this.prisma.pharmacyDuty.deleteMany({
      where: { id: dutyId, pharmacyId: id },
    });
    if (count === 0) throw new NotFoundException('Garde introuvable');
  }

  async setStock(
    user: AuthUser,
    id: string,
    medicineId: string,
    { status }: StockInput,
  ) {
    // The stock and the "back in stock" notices are saved together.
    return this.prisma.$transaction(async (db) => {
      await this.assertStaff(db, user, id);
      const medicine = await db.medicine.findUnique({
        where: { id: medicineId },
        select: { id: true },
      });
      if (!medicine) throw new NotFoundException('Médicament introuvable');
      const saved = await db.pharmacyStock.upsert({
        where: { pharmacyId_medicineId: { pharmacyId: id, medicineId } },
        create: { pharmacyId: id, medicineId, status },
        update: { status },
        select: {
          status: true,
          updatedAt: true,
          medicine: medicineFields,
          pharmacy: {
            select: { name: true, city: { select: { name: true } } },
          },
        },
      });
      if (status !== 'out_of_stock') {
        await sendStockBack(db, medicineId, {
          name: saved.pharmacy.name,
          city: saved.pharmacy.city.name,
        });
      }
      const { pharmacy: _pharmacy, ...stock } = saved;
      return stock;
    }, TX);
  }

  async removeStock(user: AuthUser, id: string, medicineId: string) {
    await this.assertStaff(this.prisma, user, id);
    await this.prisma.pharmacyStock.deleteMany({
      where: { pharmacyId: id, medicineId },
    });
  }

  /** Admin: a new pharmacy and its first pharmacist account, together. */
  async create(admin: AuthUser, dto: CreatePharmacy) {
    const passwordHash = await this.passwords.hash(dto.pharmacist.password);
    return this.withEmailCheck(() =>
      this.prisma.$transaction(async (db) => {
        const city = await db.city.findUnique({
          where: { id: dto.cityId },
          select: { id: true },
        });
        if (!city) throw new BadRequestException('Ville inconnue');
        const pharmacy = await db.pharmacy.create({
          data: {
            name: dto.name,
            cityId: dto.cityId,
            address: dto.address,
            phone: dto.phone,
          },
          select: baseFields,
        });
        await audit(db, admin, 'pharmacy.created', 'pharmacy', pharmacy.id);
        const pharmacist = await this.newPharmacist(
          db,
          admin,
          pharmacy.id,
          dto.pharmacist,
          passwordHash,
        );
        return { ...pharmacy, pharmacists: [pharmacist] };
      }),
    );
  }

  /** Admin: one more pharmacist account for a pharmacy. */
  async addPharmacist(admin: AuthUser, id: string, dto: PharmacistInput) {
    const passwordHash = await this.passwords.hash(dto.password);
    return this.withEmailCheck(() =>
      this.prisma.$transaction(async (db) => {
        const pharmacy = await db.pharmacy.findUnique({
          where: { id },
          select: { id: true },
        });
        if (!pharmacy) throw new NotFoundException(NOT_FOUND);
        return this.newPharmacist(db, admin, id, dto, passwordHash);
      }),
    );
  }

  private async newPharmacist(
    db: Db,
    admin: AuthUser,
    pharmacyId: string,
    dto: PharmacistInput,
    passwordHash: string,
  ) {
    const user = await db.user.create({
      data: {
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        roles: { create: { role: 'pharmacist' } },
        pharmacies: { create: { pharmacyId } },
      },
      select: { id: true, email: true, firstName: true, lastName: true },
    });
    await audit(db, admin, 'pharmacist.created', 'user', user.id);
    return user;
  }

  private async withEmailCheck<T>(work: () => Promise<T>) {
    try {
      return await work();
    } catch (error) {
      if (isUniqueError(error)) {
        throw new ConflictException('Cet email est déjà utilisé');
      }
      throw error;
    }
  }

  /**
   * 404 unless this pharmacist works in the pharmacy, so nobody learns
   * which pharmacies exist through these routes. `lock` keeps two saves
   * of the hours from mixing.
   */
  private async assertStaff(db: Db, user: AuthUser, id: string, lock = false) {
    const rows = lock
      ? await db.$queryRaw<{ pharmacy_id: string }[]>`
          SELECT s.pharmacy_id FROM pharmacy_staff s
          JOIN pharmacies p ON p.id = s.pharmacy_id
          WHERE s.pharmacy_id = ${id}::uuid AND s.user_id = ${user.id}::uuid
          FOR NO KEY UPDATE OF p`
      : await db.pharmacyStaff.findMany({
          where: { pharmacyId: id, userId: user.id },
          select: { pharmacyId: true },
        });
    if (rows.length === 0) throw new NotFoundException(NOT_FOUND);
  }

  private dutiesFrom(now: Date, days = DUTIES_SHOWN_DAYS) {
    return {
      where: {
        endsAt: { gt: now },
        startsAt: { lt: new Date(now.getTime() + days * 86_400_000) },
      },
      select: { id: true, startsAt: true, endsAt: true },
      orderBy: { startsAt: 'asc' as const },
    };
  }

  private view<
    T extends {
      hours: { weekday: number; opensAt: number; closesAt: number }[];
      duties: { id: string; startsAt: Date; endsAt: Date }[];
    },
  >({ hours, duties, ...pharmacy }: T, now: Date) {
    return {
      ...pharmacy,
      ...openState(hours, duties, now),
      hours: hours.map((row) => ({
        weekday: row.weekday,
        opensAt: toTime(row.opensAt),
        closesAt: toTime(row.closesAt),
      })),
      duties,
    };
  }
}

function audit(
  db: Db,
  admin: AuthUser,
  action: string,
  resourceType: string,
  resourceId: string,
) {
  return db.auditLog.create({
    data: { actorId: admin.id, action, resourceType, resourceId },
  });
}
