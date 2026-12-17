import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

const LATEST = 50;
const name = { user: { select: { firstName: true, lastName: true } } };

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** The latest ones, and how many are unread in total. */
  async list(userId: string) {
    const [rows, unread] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: LATEST,
        select: {
          id: true,
          type: true,
          content: true,
          readAt: true,
          createdAt: true,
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
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ]);
    const notifications = rows.map(({ appointment, ...notification }) => ({
      ...notification,
      appointment: appointment && {
        id: appointment.id,
        startsAt: appointment.startsAt,
        doctor: appointment.doctor.user,
        patient: appointment.patient.user,
      },
    }));
    return { unread, notifications };
  }

  async markRead(userId: string, ids: string[]) {
    await this.prisma.notification.updateMany({
      where: { userId, id: { in: ids }, readAt: null },
      data: { readAt: new Date() },
    });
  }
}
