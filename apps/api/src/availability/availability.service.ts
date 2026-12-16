import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isOverlapError } from '../prisma/errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SaveSchedule, SlotsQuery } from './availability.schemas.js';
import { freeSlots, type Slot } from './free-slots.js';
import { startOfTunisDay, tunisDate } from './tunis-time.js';

const DEFAULT_SLOT_MINUTES = 30;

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
    try {
      // One nested write, so the old week is kept if anything fails.
      await this.prisma.doctorProfile.update({
        where: { id },
        data: {
          availabilities: {
            deleteMany: {},
            create: periods.map((period) => ({ ...period, slotMinutes })),
          },
        },
      });
    } catch (error) {
      // Two saves at the same moment, for example from two open tabs.
      if (isOverlapError(error)) {
        throw new ConflictException('Your schedule was just changed elsewhere');
      }
      throw error;
    }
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
      select: {
        availabilities: true,
        appointments: {
          where: {
            // The statuses of the `appointments_no_doctor_overlap` constraint.
            status: {
              in: ['confirmed', 'checked_in', 'in_progress', 'completed'],
            },
            startsAt: { lt: startOfTunisDay(from, query.days) },
            endsAt: { gt: startOfTunisDay(from) },
          },
          select: { startsAt: true, endsAt: true },
        },
      },
    });
    if (!doctor) throw new NotFoundException('Doctor not found');
    return freeSlots({
      periods: doctor.availabilities,
      booked: doctor.appointments,
      from,
      days: query.days,
      now,
    });
  }

  private async ownDoctorId(userId: string): Promise<string> {
    const doctor = await this.prisma.doctorProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!doctor) throw new NotFoundException('Fill in your profile first');
    return doctor.id;
  }
}
