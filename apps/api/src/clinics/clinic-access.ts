import { NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../common/current-user.js';
import type { Prisma } from '../generated/prisma/client.js';

export type Db = Prisma.TransactionClient;

export const CLINIC_NOT_FOUND = 'Clinique introuvable';

/** Only these doctors are public, or can be invited. */
export const publicDoctor = {
  verificationStatus: 'verified',
  user: { status: 'active' },
} satisfies Prisma.DoctorProfileWhereInput;

/** 404 unless this account works for the clinic. */
export async function assertStaff(db: Db, user: AuthUser, clinicId: string) {
  const link = await db.clinicStaff.findUnique({
    where: { clinicId_userId: { clinicId, userId: user.id } },
    select: { clinicId: true },
  });
  if (!link) throw new NotFoundException(CLINIC_NOT_FOUND);
}

/**
 * The same check before a change. It locks the clinic, so two changes run one
 * after the other: a department can't disappear while a doctor is put in it.
 */
export async function lockAsStaff(db: Db, user: AuthUser, clinicId: string) {
  const rows = await db.$queryRaw<{ name: string }[]>`
    SELECT c.name FROM clinics c
    JOIN clinic_staff s ON s.clinic_id = c.id
    WHERE c.id = ${clinicId}::uuid AND s.user_id = ${user.id}::uuid
    FOR NO KEY UPDATE OF c`;
  if (rows.length === 0) throw new NotFoundException(CLINIC_NOT_FOUND);
  return rows[0];
}

export function audit(
  db: Db,
  actor: AuthUser,
  action: string,
  resourceId: string,
  resourceType = 'clinic',
) {
  return db.auditLog.create({
    data: { actorId: actor.id, action, resourceType, resourceId },
  });
}
