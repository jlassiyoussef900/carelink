import type { Prisma, Role } from '../generated/prisma/client.js';

/** What the API returns for a user, and what `@CurrentUser()` gives. Never the password hash. */
export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  roles: Role[];
  /** False for a doctor who hasn't completed the profile yet (feature/doctor-profiles). */
  hasDoctorProfile: boolean;
  /** Changes with each new photo; null without one. */
  photoId: string | null;
}

export const authUserSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  status: true,
  photoId: true,
  roles: { select: { role: true } },
  doctorProfile: { select: { id: true } },
} satisfies Prisma.UserSelect;

export type AuthUserRow = Prisma.UserGetPayload<{
  select: typeof authUserSelect;
}>;

export function toAuthUser(row: AuthUserRow & { email: string }): AuthUser {
  return {
    id: row.id,
    email: row.email,
    firstName: row.firstName,
    lastName: row.lastName,
    phone: row.phone,
    roles: row.roles.map((r) => r.role),
    hasDoctorProfile: row.doctorProfile !== null,
    photoId: row.photoId,
  };
}

/** The database only accepts lowercase emails. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
