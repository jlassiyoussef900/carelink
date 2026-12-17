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

export type Specialty = { id: number; name: string; nameAr: string | null };

export type City = {
  id: number;
  name: string;
  nameAr: string | null;
  governorate: string;
};

/** What everyone can see. */
export type Doctor = {
  id: string;
  firstName: string;
  lastName: string;
  bio: string | null;
  clinicAddress: string | null;
  specialty: Specialty;
  city: City;
};

/** What doctors see of their own profile. */
export type OwnDoctorProfile = Doctor & {
  licenseNumber: string;
  verificationStatus: 'pending' | 'verified' | 'rejected';
};

/** Answer of GET /doctors (search). */
export type DoctorSearchResult = {
  items: Doctor[];
  total: number;
  page: number;
  pageSize: number;
};
