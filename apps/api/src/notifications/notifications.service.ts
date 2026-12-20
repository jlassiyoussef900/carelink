import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const LATEST = 50;
const name = { user: { select: { firstName: true, lastName: true } } };

/** Mine, and those of the children I am the guardian of. */
const readableBy = (userId: string): Prisma.NotificationWhereInput => ({
  OR: [
    { userId },
    {
      user: {
        patientProfile: {
          familyLinks: {
            some: { memberId: userId, kind: 'guardian', status: 'active' },
          },
        },
      },
    },
  ],
});

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** The latest ones, and how many are unread in total. */
  async list(userId: string) {
    const [rows, unread] = await Promise.all([
      this.prisma.notification.findMany({
        where: readableBy(userId),
        orderBy: { createdAt: 'desc' },
        take: LATEST,
        select: {
          id: true,
          type: true,
          content: true,
          medicineId: true,
          readAt: true,
          createdAt: true,
          userId: true,
          user: {
            select: {
              firstName: true,
              lastName: true,
              patientProfile: { select: { id: true } },
            },
          },
          appointment: {
            select: {
              id: true,
              startsAt: true,
              doctor: { select: name },
              patient: { select: name },
            },
          },
        },
      }),
      this.prisma.notification.count({
        where: { ...readableBy(userId), readAt: null },
      }),
    ]);
    const notifications = rows.map(
      ({ appointment, user, userId: owner, ...notification }) => ({
        ...notification,
        /** The child it is about; null for the reader's own. */
        person:
          owner === userId
            ? null
            : {
                patientId: user.patientProfile?.id,
                firstName: user.firstName,
                lastName: user.lastName,
              },
        appointment: appointment && {
          id: appointment.id,
          startsAt: appointment.startsAt,
          doctor: appointment.doctor.user,
          patient: appointment.patient.user,
        },
      }),
    );
    return { unread, notifications };
  }

  async markRead(userId: string, ids: string[]) {
    await this.prisma.notification.updateMany({
      where: { ...readableBy(userId), id: { in: ids }, readAt: null },
      data: { readAt: new Date() },
    });
  }
}
