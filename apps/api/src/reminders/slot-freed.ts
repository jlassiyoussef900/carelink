import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  APPOINTMENT_STATUS_CHANGED,
  type AppointmentStatusChanged,
} from '../appointments/appointment-events.js';
import { TAKEN_STATUSES } from '../availability/availability.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { dayText } from './when.js';

/** A time this close is too soon for anyone to come instead. */
const AT_LEAST_AHEAD_MS = 60 * 60 * 1000;
/** Only the patients booked within this time after the freed one. */
const WITHIN_MS = 14 * 24 * 60 * 60 * 1000;
/** At most this many patients are told about one freed time. */
const MAX_TOLD = 10;

/**
 * When a confirmed time comes free (cancelled, or moved), tells the doctor's
 * patients who are booked later, so one of them can come earlier.
 */
@Injectable()
export class SlotFreedNotifications {
  constructor(private readonly prisma: PrismaService) {}

  // If this fails, Nest logs the error and the change itself is kept.
  @OnEvent(APPOINTMENT_STATUS_CHANGED)
  async notify(event: AppointmentStatusChanged, now = new Date()) {
    const freedId = await this.freedAppointment(event);
    if (!freedId) return;
    const freed = await this.prisma.appointment.findUnique({
      where: { id: freedId },
      select: {
        doctorId: true,
        patientId: true,
        startsAt: true,
        endsAt: true,
        doctor: { select: { user: { select: { lastName: true } } } },
      },
    });
    if (
      !freed ||
      freed.startsAt.getTime() < now.getTime() + AT_LEAST_AHEAD_MS
    ) {
      return;
    }
    // Someone else may already have it (a move into the same time, say).
    const taken = await this.prisma.appointment.findFirst({
      where: {
        doctorId: freed.doctorId,
        status: { in: [...TAKEN_STATUSES] },
        startsAt: { lt: freed.endsAt },
        endsAt: { gt: freed.startsAt },
      },
      select: { id: true },
    });
    if (taken) return;
    const later = await this.prisma.appointment.findMany({
      where: {
        doctorId: freed.doctorId,
        patientId: { not: freed.patientId },
        status: { in: ['pending', 'confirmed'] },
        startsAt: {
          gte: freed.endsAt,
          lt: new Date(freed.startsAt.getTime() + WITHIN_MS),
        },
      },
      select: {
        id: true,
        patientId: true,
        patient: { select: { userId: true } },
      },
      orderBy: { startsAt: 'asc' },
    });
    // One notice per patient, about their soonest appointment.
    const seen = new Set<string>();
    const told = later
      .filter((row) => !seen.has(row.patientId) && seen.add(row.patientId))
      .slice(0, MAX_TOLD);
    if (told.length === 0) return;
    await this.prisma.notification.createMany({
      data: told.map((row) => ({
        userId: row.patient.userId,
        appointmentId: row.id,
        type: 'slot_freed' as const,
        content: `Un créneau s’est libéré chez le Dr ${freed.doctor.user.lastName} le ${dayText(freed.startsAt)}. Pour venir plus tôt, vous pouvez déplacer votre rendez-vous.`,
      })),
    });
  }

  /** The appointment whose confirmed time this change gave up, if any. */
  private async freedAppointment(event: AppointmentStatusChanged) {
    if (event.slotTaken) return null;
    if (
      event.status === 'cancelled' &&
      event.from === 'confirmed' &&
      !event.move
    ) {
      return event.appointmentId;
    }
    // A move that took effect: the old time is free now.
    if (event.move === 'accepted' || event.move === 'done') {
      const moved = await this.prisma.appointment.findUnique({
        where: { id: event.appointmentId },
        select: { rescheduledFromId: true },
      });
      return moved?.rescheduledFromId ?? null;
    }
    return null;
  }
}
