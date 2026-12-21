import { Injectable, NotFoundException } from '@nestjs/common';
import type { AppointmentStatus, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SaveSchedule, SlotsQuery } from './availability.schemas.js';
import { withoutDaysOff } from './days-off.js';
import { freeSlots, type Slot } from './free-slots.js';
import { startOfTunisDay, tunisDate } from './tunis-time.js';

const DEFAULT_SLOT_MINUTES = 30;
/** How far the search looks for the next free slot. */
const NEXT_SLOT_DAYS = 14;

/**
 * An appointment in one of these statuses takes the doctor's time. They are the
 * ones of the `appointments_no_doctor_overlap` constraint in the database.
 */
export const TAKEN_STATUSES = [
  'confirmed',
  'checked_in',
  'in_progress',
  'completed',
] as const satisfies readonly AppointmentStatus[];

/** What decides which slots of these days are free. */
const slotFields = (from: string, days: number) =>
  ({
    availabilities: true,
    timeOff: {
      where: {
        endsOn: { gte: new Date(from) },
        startsOn: { lt: new Date(Date.parse(from) + days * 86_400_000) },
      },
      select: { startsOn: true, endsOn: true },
    },
    appointments: {
      where: {
        status: { in: [...TAKEN_STATUSES] },
        startsAt: { lt: startOfTunisDay(from, days) },
        endsAt: { gt: startOfTunisDay(from) },
      },
      select: { startsAt: true, endsAt: true },
    },
  }) satisfies Prisma.DoctorProfileSelect;

type SlotSource = Prisma.DoctorProfileGetPayload<{
  select: ReturnType<typeof slotFields>;
}>;

/** In order. No free time on the doctor's days off. */
function slotsOf(doctor: SlotSource, from: string, days: number, now: Date) {
  return withoutDaysOff(
    freeSlots({
      periods: doctor.availabilities,
      booked: doctor.appointments,
      from,
      days,
      now,
    }),
    doctor.timeOff,
  );
}

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  async getSchedule(userId: string): Promise<SaveSchedule> {
    const doctorId = await this.ownDoctorId(userId);
    const rows = await this.prisma.availability.findMany({
      where: { doctorId },
      orderBy: [{ weekday: 'asc' }, { startMinute: 'asc' }],
    });
    return {
      slotMinutes: rows[0]?.slotMinutes ?? DEFAULT_SLOT_MINUTES,
      periods: rows.map(({ weekday, startMinute, endMinute }) => ({
        weekday,
        startMinute,
        endMinute,
      })),
    };
  }

  /** Replaces the whole week. Appointments that are already booked stay. */
  async saveSchedule(userId: string, schedule: SaveSchedule) {
    const id = await this.ownDoctorId(userId);
    const { slotMinutes, periods } = schedule;
    // All or nothing, so the old week is kept if anything fails.
    await this.prisma.$transaction(
      async (tx) => {
        // Two saves at the same moment, for example from two open tabs, would
        // each miss the other's rows and keep both weeks. The lock makes the
        // second one wait, then replace the first.
        await tx.$queryRaw`
          SELECT id FROM doctor_profiles WHERE id = ${id}::uuid FOR UPDATE`;
        await tx.availability.deleteMany({ where: { doctorId: id } });
        await tx.availability.createMany({
          data: periods.map((period) => ({
            ...period,
            slotMinutes,
            doctorId: id,
          })),
        });
      },
      // Neon can need a few seconds to wake up.
      { maxWait: 10_000, timeout: 15_000 },
    );
    return this.getSchedule(userId);
  }

  /**
   * Free slots of a doctor whom patients can see. A pending request does not
   * take a slot: several patients can ask, and the doctor accepts one.
   */
  async getFreeSlots(doctorId: string, query: SlotsQuery): Promise<Slot[]> {
    const now = new Date();
    const from = query.from ?? tunisDate(now);
    const doctor = await this.prisma.doctorProfile.findFirst({
      where: {
        id: doctorId,
        verificationStatus: 'verified',
        user: { status: 'active' },
      },
      select: slotFields(from, query.days),
    });
    if (!doctor) throw new NotFoundException('Médecin introuvable');
    return slotsOf(doctor, from, query.days, now);
  }

  /**
   * When each doctor is next free, today and the 13 days after. A doctor with
   * no free slot isn't in the answer. The same slots as `getFreeSlots`.
   */
  async nextFreeSlots(
    doctorIds: string[],
    now = new Date(),
  ): Promise<Map<string, Date>> {
    const from = tunisDate(now);
    const doctors = await this.prisma.doctorProfile.findMany({
      where: { id: { in: doctorIds } },
      select: { id: true, ...slotFields(from, NEXT_SLOT_DAYS) },
    });
    const next = new Map<string, Date>();
    for (const doctor of doctors) {
      const [slot] = slotsOf(doctor, from, NEXT_SLOT_DAYS, now);
      if (slot) next.set(doctor.id, slot.startsAt);
    }
    return next;
  }

  private async ownDoctorId(userId: string): Promise<string> {
    const doctor = await this.prisma.doctorProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!doctor) throw new NotFoundException('Remplissez d’abord votre profil');
    return doctor.id;
  }
}
