export type Role = 'patient' | 'doctor' | 'secretary' | 'admin';

/** Same shape as AuthUser in apps/api/src/auth/auth-user.ts. */
export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  roles: Role[];
  hasDoctorProfile: boolean;
}

export interface RegisterInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: 'patient' | 'doctor';
}
