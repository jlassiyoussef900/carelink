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
  verificationStatus: "pending" | "verified" | "rejected";
};

/** Answer of GET /doctors (search). */
export type DoctorSearchResult = {
  items: Doctor[];
  total: number;
  page: number;
  pageSize: number;
};
