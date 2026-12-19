import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  APPOINTMENT_STATUS_CHANGED,
  type AppointmentStatusChanged,
} from '../appointments/appointment-events.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { queueOf } from './waiting-room.service.js';

/** Statuses that change who is in the waiting room or who is next. */
const MOVES_QUEUE = new Set([
  'checked_in',
  'in_progress',
  'completed',
  'no_show',
  'cancelled',
]);

/**
 * Tells a patient when it is their turn, and the first patient waiting that
 * they are next (once per appointment).
 */
@Injectable()
export class QueueNotifications {
  constructor(private readonly prisma: PrismaService) {}

  // If this fails, Nest logs the error and the appointment keeps its new status.
  @OnEvent(APPOINTMENT_STATUS_CHANGED)
  async notify(event: AppointmentStatusChanged) {
    if (event.move || !MOVES_QUEUE.has(event.status)) return;
    const appointment = await this.prisma.appointment.findUnique({
      where: { id: event.appointmentId },
      select: {
        doctorId: true,
        doctor: { select: { user: { select: { lastName: true } } } },
      },
    });
    if (!appointment) return;
    const name = `Dr ${appointment.doctor.user.lastName}`;
    if (event.status === 'in_progress') {
      await this.prisma.notification.create({
        data: {
          userId: event.patientUserId,
          appointmentId: event.appointmentId,
          type: 'queue_turn',
          content: `C’est votre tour : le ${name} vous attend.`,
        },
      });
    }
    const [next] = await queueOf(this.prisma, appointment.doctorId, new Date());
    if (!next) return;
    const told = await this.prisma.notification.findFirst({
      where: { appointmentId: next.id, type: 'queue_next' },
      select: { id: true },
    });
    if (told) return;
    const patient = await this.prisma.patientProfile.findUnique({
      where: { id: next.patientId },
      select: { userId: true },
    });
    if (!patient) return;
    await this.prisma.notification.create({
      data: {
        userId: patient.userId,
        appointmentId: next.id,
        type: 'queue_next',
        content: `Vous êtes le prochain patient du ${name}. Restez près de la salle d’attente.`,
      },
    });
  }
}
