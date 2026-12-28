import { Injectable } from '@nestjs/common';
import { startOfTunisDay, tunisDate } from '../availability/tunis-time.js';
import type {
  AppointmentStatus,
  Prisma,
  Role,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PAGE_SIZE } from './admin.schemas.js';
import {
  HISTORY_TYPES,
  type HistoryQuery,
  type InsightsQuery,
} from './insights.schemas.js';

/** What only a patient or a family member does, whatever their job is. */
const AS_PATIENT = ['record_share.', 'family_', 'lab.allowed', 'lab.withdrawn'];

@Injectable()
export class InsightsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Totals only. The period is the last `days` days in Tunis, today included,
   * by the day of the appointment. One that was moved counts once: the old one
   * (`rescheduled`) is left out.
   */
  async numbers({ days }: InsightsQuery, now = new Date()) {
    const today = tunisDate(now);
    const start = startOfTunisDay(today, 1 - days);
    const end = startOfTunisDay(today, 1);

    const [
      roles,
      doctorsToVerify,
      pharmacies,
      labs,
      clinics,
      rows,
      specialties,
    ] = await Promise.all([
      this.prisma.userRole.groupBy({
        by: ['role'],
        // A child's profile has no login, so it isn't an account.
        where: { user: { status: 'active', email: { not: null } } },
        _count: true,
      }),
      this.prisma.doctorProfile.count({
        where: { verificationStatus: 'pending' },
      }),
      this.prisma.pharmacy.count(),
      this.prisma.lab.count(),
      this.prisma.clinic.count(),
      this.prisma.$queryRaw<
        { day: string; status: AppointmentStatus; count: number }[]
      >`
          SELECT to_char(starts_at AT TIME ZONE 'Africa/Tunis', 'YYYY-MM-DD') AS day,
                 status::text AS status, count(*)::int AS count
          FROM appointments
          WHERE starts_at >= ${start} AND starts_at < ${end}
            AND status <> 'rescheduled'
          GROUP BY 1, 2`,
      this.prisma.$queryRaw<{ name: string; count: number }[]>`
          SELECT s.name, count(*)::int AS count
          FROM appointments a
          JOIN doctor_profiles d ON d.id = a.doctor_id
          JOIN specialties s ON s.id = d.specialty_id
          WHERE a.starts_at >= ${start} AND a.starts_at < ${end}
            AND a.status <> 'rescheduled'
          GROUP BY s.id, s.name
          ORDER BY count(*) DESC, s.name
          LIMIT 5`,
    ]);

    const sum = (keep: (row: (typeof rows)[number]) => boolean) =>
      rows.filter(keep).reduce((total, row) => total + row.count, 0);
    const total = sum(() => true);
    const completed = sum((row) => row.status === 'completed');
    const cancelled = sum((row) => row.status === 'cancelled');
    const missed = sum((row) => row.status === 'no_show');
    return {
      now: {
        accounts: Object.fromEntries(
          roles.map((row) => [row.role, row._count]),
        ) as Partial<Record<Role, number>>,
        doctorsToVerify,
        pharmacies,
        labs,
        clinics,
      },
      appointments: {
        total,
        completed,
        cancelled,
        missed,
        other: total - completed - cancelled - missed,
        /** Every day of the period, also those without an appointment. */
        byDay: Array.from({ length: days }, (_, i) => {
          const day = tunisDate(startOfTunisDay(today, 1 - days + i));
          return { day, count: sum((row) => row.day === day) };
        }),
      },
      specialties,
    };
  }

  /**
   * Who did what, newest first. Never which patient: seeing who consults whom
   * is already health information.
   */
  async history({ type, from, to, page }: HistoryQuery) {
    const where: Prisma.AuditLogWhereInput = {
      createdAt: {
        gte: from && startOfTunisDay(from),
        lt: to && startOfTunisDay(to, 1),
      },
      ...(type && {
        OR: HISTORY_TYPES[type].map((start) => ({
          action: { startsWith: start },
        })),
      }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        select: {
          id: true,
          action: true,
          purpose: true,
          createdAt: true,
          actor: {
            select: {
              firstName: true,
              lastName: true,
              roles: { select: { role: true } },
            },
          },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    const items = rows.map(({ actor, purpose, ...row }) => ({
      ...row,
      actor: actor && publicActor(row.action, purpose, actor),
    }));
    return { items, total, page, pageSize: PAGE_SIZE };
  }
}

/**
 * Only a professional, at work, has a name here. A patient who shares their
 * record just before a doctor opens one would otherwise say whose it is. A
 * professional who acts as a patient is shown as any other patient.
 */
function publicActor(
  action: string,
  purpose: string | null,
  actor: { firstName: string; lastName: string; roles: { role: Role }[] },
): { role: Role; name: string | null } {
  const role = actor.roles.find((row) => row.role !== 'patient')?.role;
  const asPatient =
    purpose === 'personal' ||
    AS_PATIENT.some((start) => action.startsWith(start));
  if (!role || asPatient) return { role: 'patient', name: null };
  // Their own account is not their work either.
  const own = action.startsWith('account.');
  return { role, name: own ? null : `${actor.firstName} ${actor.lastName}` };
}
