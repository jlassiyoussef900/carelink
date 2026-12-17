import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  APPOINTMENT_STATUS_CHANGED,
  type AppointmentStatusChanged,
} from '../appointments/appointment-events.js';
import type {
  AppointmentStatus,
  NotificationType,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** The other statuses happen at the clinic, so nobody needs a message. */
const messages: Partial<
  Record<AppointmentStatus, { type: NotificationType; content: string }>
> = {
  pending: {
    type: 'appointment_requested',
    content: 'Nouvelle demande de rendez-vous.',
  },
  confirmed: {
    type: 'appointment_confirmed',
    content: 'Votre rendez-vous est confirmé.',
  },
  cancelled: {
    type: 'appointment_cancelled',
    content: 'Votre rendez-vous a été annulé.',
  },
};

/** The doctor didn't refuse this request: the time went to someone else. */
const slotTakenMessage = {
  type: 'appointment_cancelled',
  content:
    'Ce créneau a été attribué à un autre patient. Vous pouvez choisir un autre horaire.',
} as const;

/** Tells the other person when an appointment is requested or changes. */
@Injectable()
export class AppointmentNotifications {
  constructor(private readonly prisma: PrismaService) {}

  // If this fails, Nest logs the error and the appointment keeps its new status.
  @OnEvent(APPOINTMENT_STATUS_CHANGED)
  async notify(event: AppointmentStatusChanged) {
    const message = event.slotTaken ? slotTakenMessage : messages[event.status];
    if (!message) return;
    await this.prisma.notification.create({
      data: {
        ...message,
        appointmentId: event.appointmentId,
        userId:
          event.actor === 'doctor' ? event.patientUserId : event.doctorUserId,
      },
    });
  }
}
