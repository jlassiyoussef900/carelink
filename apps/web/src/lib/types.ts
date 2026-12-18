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

/** A doctor's usual week. */
export type Schedule = {
  /** Length of one appointment. */
  slotMinutes: number;
  periods: {
    /** 1 = Monday ... 7 = Sunday. */
    weekday: number;
    /** Minutes after midnight in Tunis: 540 = 09:00. */
    startMinute: number;
    endMinute: number;
  }[];
};

/** A free time slot, as ISO dates. */
export type Slot = { startsAt: string; endsAt: string };

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'checked_in'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show'
  | 'rescheduled';

export type Appointment = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  /** When the patient arrived at the clinic. */
  checkedInAt: string | null;
  doctor: {
    id: string;
    firstName: string;
    lastName: string;
    specialty: Specialty;
  };
  patient: { id: string; firstName: string; lastName: string };
  /** What the logged-in user can do now: show one button for each. */
  nextStatuses: AppointmentStatus[];
  /** Whether the logged-in user can move it to another time now. */
  canReschedule: boolean;
  /** The appointment this one moves. Still `confirmed`: a move request. */
  movedFrom: MoveEnd | null;
  /** Where a `rescheduled` appointment went. */
  movedTo: MoveEnd | null;
  /** A move request for this appointment, waiting for an answer. */
  pendingMove: MoveEnd | null;
};

/** The other appointment of a move. */
export type MoveEnd = {
  id: string;
  startsAt: string;
  status: AppointmentStatus;
};

export type DoctorDashboard = {
  /** YYYY-MM-DD in Tunis. */
  date: string;
  appointments: Appointment[];
  requests: Appointment[];
  /** Arrived today and not seen yet, first arrived first. */
  waiting: Appointment[];
};

/** A doctor that a secretary works for. */
export type SecretaryDoctor = {
  id: string;
  firstName: string;
  lastName: string;
  specialty: Specialty;
};

export type Secretary = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
};

type PersonName = { firstName: string; lastName: string };

export type Notifications = {
  /** All unread ones, also those too old to be in the list. */
  unread: number;
  notifications: {
    id: string;
    type: string;
    content: string;
    readAt: string | null;
    createdAt: string;
    appointment: {
      id: string;
      startsAt: string;
      doctor: PersonName;
      patient: PersonName;
    } | null;
  }[];
};

/** `GET /patients/me/appointments`. */
export type PatientAppointments = {
  /** Active and not ended, soonest first. */
  upcoming: Appointment[];
  /** Everything else, newest first, at most 20. */
  history: Appointment[];
};

export type VerificationStatus = 'pending' | 'verified' | 'rejected';
export type UserStatus = 'active' | 'suspended';

export type AdminDoctor = {
  id: string;
  licenseNumber: string;
  verificationStatus: VerificationStatus;
  createdAt: string;
  specialty: { id: number; name: string };
  city: { id: number; name: string; governorate: string };
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    status: UserStatus;
  };
};

export type AdminUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: UserStatus;
  createdAt: string;
  roles: Role[];
};

export type AdminUserPage = {
  items: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
};

export type StockStatus = "available" | "low" | "out_of_stock";

export type Medicine = {
  id: string;
  name: string;
  molecule: string;
  dosage: string;
  form: string;
  stock: StockStatus;
  stockUpdatedAt: string;
};

/** Alternatives have the same molecule, dosage and form. In stock first. */
export type MedicineWithAlternatives = Medicine & { alternatives: Medicine[] };

/** At most 20 items; `total` counts every match. */
export type MedicineSearchResult = { items: Medicine[]; total: number };

export type EntryKind = "condition" | "allergy" | "vaccination" | "consultation";
export type AllergySeverity = "mild" | "moderate" | "severe";

/** One line of a medical record. Dates are YYYY-MM-DD. */
export type MedicalEntry = {
  id: string;
  kind: EntryKind;
  title: string;
  details: string | null;
  occurredOn: string;
  endedOn: string | null;
  reaction: string | null;
  severity: AllergySeverity | null;
  dose: string | null;
  appointmentId: string | null;
  followUpOn: string | null;
  /** Who wrote it: the patient, or a doctor. */
  source: "patient" | "doctor";
  author: { firstName: string; lastName: string } | null;
  /** It replaced an earlier version. */
  corrected: boolean;
  createdAt: string;
  /** The logged-in user wrote it, so they can correct or remove it. */
  canChange: boolean;
};

/** What `POST .../record` takes. */
export type EntryBody =
  | {
      kind: "condition";
      title: string;
      occurredOn: string;
      endedOn?: string;
      details?: string;
    }
  | {
      kind: "allergy";
      title: string;
      occurredOn: string;
      reaction?: string;
      severity?: AllergySeverity;
      details?: string;
    }
  | {
      kind: "vaccination";
      title: string;
      occurredOn: string;
      dose?: string;
      details?: string;
    }
  | {
      kind: "consultation";
      appointmentId: string;
      title: string;
      details: string;
      followUpOn?: string;
    };

export type RecordShares = {
  doctors: {
    id: string;
    firstName: string;
    lastName: string;
    specialty: Specialty;
    /** Null when the record isn't shared with this doctor. */
    sharedAt: string | null;
  }[];
};

export type SharedPatient = {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  sharedAt: string;
};

export type DoctorPatientRecord = {
  patient: Omit<SharedPatient, "sharedAt">;
  entries: MedicalEntry[];
  /** Completed appointments of this doctor that have no summary yet. */
  toSummarize: { id: string; startsAt: string }[];
};
