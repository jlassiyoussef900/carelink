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

type Messages = Partial<
  Record<AppointmentStatus, { type: NotificationType; content: string }>
>;

/** The other statuses happen at the clinic, so nobody needs a message. */
const forPatient: Messages = {
  confirmed: {
    type: 'appointment_confirmed',
    content: 'Votre rendez-vous est confirmé.',
  },
  cancelled: {
    type: 'appointment_cancelled',
    content: 'Votre rendez-vous a été annulé.',
  },
};
const forClinic: Messages = {
  pending: {
    type: 'appointment_requested',
    content: 'Nouvelle demande de rendez-vous.',
  },
  cancelled: {
    type: 'appointment_cancelled',
    content: 'Le patient a annulé son rendez-vous.',
  },
};

/** The doctor didn't refuse this request: the time went to someone else. */
const slotTakenMessage = {
  type: 'appointment_cancelled',
  content:
    'Ce créneau a été attribué à un autre patient. Vous pouvez choisir un autre horaire.',
} as const;

/** Tells the other side when an appointment is requested or changes. */
@Injectable()
export class AppointmentNotifications {
  constructor(private readonly prisma: PrismaService) {}

  // If this fails, Nest logs the error and the appointment keeps its new status.
  @OnEvent(APPOINTMENT_STATUS_CHANGED)
  async notify(event: AppointmentStatusChanged) {
    const byPatient = event.actor === 'patient';
    const message = event.slotTaken
      ? slotTakenMessage
      : (byPatient ? forClinic : forPatient)[event.status];
    if (!message) return;
    const userIds = byPatient
      ? await this.clinic(event.doctorUserId)
      : [event.patientUserId];
    await this.prisma.notification.createMany({
      data: userIds.map((userId) => ({
        ...message,
        userId,
        appointmentId: event.appointmentId,
      })),
    });
  }

  /** The doctor, and the people who still work as their secretary. */
  private async clinic(doctorUserId: string) {
    const links = await this.prisma.doctorSecretary.findMany({
      where: {
        doctor: { userId: doctorUserId },
        secretary: {
          status: 'active',
          roles: { some: { role: 'secretary' } },
        },
      },
      select: { secretaryId: true },
    });
    return [doctorUserId, ...links.map((link) => link.secretaryId)];
  }
}
