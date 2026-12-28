export type Role = 'patient' | 'doctor' | 'secretary' | 'admin' | 'pharmacist' | 'lab' | 'clinic';

/** Same shape as AuthUser in apps/api/src/auth/auth-user.ts. */
export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  roles: Role[];
  hasDoctorProfile: boolean;
  /** Changes with each new photo; null without one. */
  photoId: string | null;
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

export type Language = 'ar' | 'fr' | 'en' | 'it' | 'de';
export type ConsultationType = 'clinic' | 'home';

/** What everyone can see. */
export type Doctor = {
  id: string;
  firstName: string;
  lastName: string;
  photoId: string | null;
  bio: string | null;
  clinicAddress: string | null;
  languages: Language[];
  consultationTypes: ConsultationType[];
  specialty: Specialty;
  city: City;
};

/** Answer of GET /doctors/:id. */
export type DoctorPage = Doctor & {
  clinic: { id: string; name: string } | null;
};

/** What doctors see of their own profile. */
export type OwnDoctorProfile = Doctor & {
  licenseNumber: string;
  verificationStatus: 'pending' | 'verified' | 'rejected';
};

/** Answer of GET /doctors (search). */
export type DoctorSearchResult = {
  /** `nextSlot`: the next free time within 14 days, as an ISO date. */
  items: (Doctor & { nextSlot: string | null })[];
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
    /** The child it is about; null for the reader's own. */
    person: (PersonName & { patientId: string }) | null;
    /** The medicine of a `stock_back` notice, to open its page. */
    medicineId: string | null;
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

/** What the AI read. `certain` is false when the patient has to look again. */
export type ReadMedicine = { name: string; dosage: string; certain: boolean };

export type CheckedMedicine = {
  name: string;
  dosage: string;
  /** Exactly this brand or molecule and this dosage. In stock first. */
  matches: MedicineWithAlternatives[];
};

export type IntakeStatus = 'taken' | 'missed';

/** One dose of today. `due`: it can be marked now (from an hour before). */
export type Dose = {
  scheduledAt: string;
  time: string;
  status: IntakeStatus | null;
  due: boolean;
};

/** A medicine the patient takes, copied from the doctor's instructions. */
export type Treatment = {
  id: string;
  name: string;
  dose: string;
  times: string[];
  startDate: string;
  endDate: string | null;
  instructions: string | null;
  unitsLeft: number | null;
  unitsPerDose: number;
  daysLeft: number | null;
  runningOut: boolean;
  stoppedAt: string | null;
  finished: boolean;
  doses: Dose[];
  medicine: {
    id: string;
    name: string;
    dosage: string;
    form: string;
    stock: StockStatus;
    alternativesAvailable: number;
  } | null;
};

export type Treatments = {
  today: string;
  current: Treatment[];
  finished: Treatment[];
};

/** A duty ("garde"): open even outside the opening hours. */
export type PharmacyDuty = { id?: string; startsAt: string; endsAt: string };

/** Times as 'HH:MM', Tunis time; '24:00' is midnight at the end of the day. */
export type PharmacyHours = {
  weekday: number;
  opensAt: string;
  closesAt: string;
};

/** A pharmacy in the search results. */
export type Pharmacy = {
  id: string;
  name: string;
  address: string;
  phone: string | null;
  city: { id: number; name: string; governorate: string };
  openNow: boolean;
  onDutyNow: boolean;
  /** When the hours running now end, or null. */
  closesAt: string | null;
  /** The duty running now, or the next one within 24 hours. */
  duty: PharmacyDuty | null;
  /** Only when searching for a medicine. */
  stock?: { status: StockStatus; updatedAt: string } | null;
};

export type PharmacySearchResult = {
  items: Pharmacy[];
  total: number;
  page: number;
  pageSize: number;
};

export type PharmacyDetail = Omit<Pharmacy, 'stock'> & {
  hours: PharmacyHours[];
  duties: Required<PharmacyDuty>[];
};

export type PharmacyStockRow = {
  status: StockStatus;
  updatedAt: string;
  medicine: Pick<Medicine, 'id' | 'name' | 'molecule' | 'dosage' | 'form'>;
};

/** What a pharmacist of the pharmacy sees. */
export type ManagedPharmacy = PharmacyDetail & { stock: PharmacyStockRow[] };

/** A pharmacy a pharmacist works in. */
export type OwnPharmacy = Pick<
  Pharmacy,
  'id' | 'name' | 'address' | 'phone' | 'city'
>;

/** The patient's place in one doctor's waiting room today. */
export type WaitingRoomPlace = {
  appointmentId: string;
  startsAt: string;
  checkedInAt: string | null;
  doctor: { id: string; firstName: string; lastName: string };
} & (
  | { yourTurn: true }
  | {
      yourTurn: false;
      position: number;
      ahead: number;
      waitingTotal: number;
      consultationRunning: boolean;
      /** An estimate, always shown as one. */
      estimate: {
        minutes: number;
        perConsultation: number;
        basis: 'today' | 'appointments';
      };
    }
);

export type WaitingRooms = { items: WaitingRoomPlace[] };

export type DocumentCategory =
  | 'prescription'
  | 'lab_result'
  | 'imaging'
  | 'report'
  | 'vaccination'
  | 'invoice'
  | 'other';

/** A patient's document. `aiText` is read by AI: shown as such until checked. */
export type PatientDocument = {
  id: string;
  title: string;
  category: DocumentCategory;
  documentDate: string | null;
  mimeType: string;
  sizeBytes: number;
  aiText: string | null;
  aiReadAt: string | null;
  textCheckedAt: string | null;
  createdAt: string;
  /** The laboratory that sent it, or null when the patient added it. */
  lab: { id: string; name: string } | null;
  shares: { sharedAt: string; doctor: { id: string; firstName: string; lastName: string } }[];
};

export type MyDocuments = {
  documents: PatientDocument[];
  /** The doctors the patient can share with. */
  doctors: { id: string; firstName: string; lastName: string }[];
};

/** A document shared with the doctor. */
export type SharedDocument = Omit<PatientDocument, 'shares'> & {
  sharedAt: string;
  patient: { firstName: string; lastName: string };
};

/** A day of the doctor's week calendar. */
export type CalendarDay = {
  date: string;
  weekday: number;
  dayOff: { id: string; reason: string | null } | null;
  hours: { start: string; end: string }[];
  appointments: {
    id: string;
    startsAt: string;
    endsAt: string;
    status: AppointmentStatus;
    patient: { firstName: string; lastName: string };
    hasNote: boolean;
    canWriteNote: boolean;
  }[];
};

export type CalendarWeek = {
  weekStart: string;
  previousWeek: string;
  nextWeek: string;
  days: CalendarDay[];
};

/** The week of every doctor a secretary works for. */
export type SecretaryWeek = {
  weekStart: string;
  previousWeek: string;
  nextWeek: string;
  doctors: SecretaryDoctor[];
  days: {
    date: string;
    weekday: number;
    /** One per doctor, in the order of `doctors`. */
    doctors: {
      doctorId: string;
      dayOff: boolean;
      hours: { start: string; end: string }[];
    }[];
    appointments: {
      id: string;
      doctorId: string;
      startsAt: string;
      endsAt: string;
      status: AppointmentStatus;
      patient: { firstName: string; lastName: string };
    }[];
  }[];
};

/** A period the doctor doesn't work, first and last day included. */
export type TimeOff = {
  id: string;
  startsOn: string;
  endsOn: string;
  reason: string | null;
};

/** The doctor's private note on one appointment. */
export type ConsultationNote = {
  appointmentId: string;
  text: string;
  followUpOn: string | null;
  followUpDoneAt: string | null;
};

export type NoteView = {
  appointment: {
    id: string;
    startsAt: string;
    endsAt: string;
    status: AppointmentStatus;
    patient: { firstName: string; lastName: string };
  };
  note: ConsultationNote | null;
};

export type FollowUp = {
  appointmentId: string;
  text: string;
  followUpOn: string;
  consultationOn: string;
  patient: { firstName: string; lastName: string };
};

export type DoctorPatient = {
  id: string;
  firstName: string;
  lastName: string;
  consultations: number;
  lastConsultation: string | null;
  nextAppointment: string | null;
};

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

/** What a family member may do for a patient. */
export type Can = {
  appointments: boolean;
  treatments: boolean;
  record: boolean;
};

/** What the helper is to the person helped. */
export type Relationship = "parent" | "child" | "spouse" | "sibling" | "other";

/** The name is the other person's: the patient, or the helper. */
export type FamilyLink = {
  id: string;
  patientId: string;
  /** A guardian created the profile of a child, who has no account. */
  kind: "guardian" | "caregiver";
  relationship: Relationship;
  status: "pending" | "active";
  firstName: string;
  lastName: string;
  can: Can;
};

export type Family = {
  /** Those I can act for. */
  people: FamilyLink[];
  /** Those who ask for my help. */
  invitations: FamilyLink[];
  /** Those who can act for me, also the ones who haven't answered. */
  caregivers: FamilyLink[];
};

/** A service of a laboratory. Price in dinars, delay in days. */
export type LabServiceItem = {
  id: number;
  name: string;
  price: number | null;
  delayDays: number | null;
};

/** A laboratory, as anyone sees it. */
export type Lab = {
  id: string;
  name: string;
  address: string;
  phone: string | null;
  city: { id: number; name: string; governorate: string };
  services: LabServiceItem[];
};

export type LabSearchResult = {
  total: number;
  page: number;
  pageSize: number;
  items: Lab[];
};

/** A lab the account works in. */
export type OwnLab = { id: string; name: string; city: { name: string } };

/** What the staff of a lab sees: only the patients who allow it now. */
export type ManagedLab = Lab & {
  patients: {
    id: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string | null;
    allowedAt: string;
  }[];
  sent: {
    id: string;
    title: string;
    documentDate: string | null;
    createdAt: string;
    patient: { id: string; firstName: string; lastName: string };
  }[];
};

/** A lab the patient allows to send them results. */
export type AllowedLab = {
  id: string;
  name: string;
  city: { name: string };
  allowedAt: string;
};

export type ExpenseCategory =
  | "consultation"
  | "medicines"
  | "analyses"
  | "imaging"
  | "dental"
  | "other";
export type ReimbursementStatus =
  | "to_send"
  | "sent"
  | "reimbursed"
  | "refused"
  | "not_applicable";

/** What the patient paid. Amounts in dinars, days as YYYY-MM-DD. */
export type Expense = {
  id: string;
  spentOn: string;
  category: ExpenseCategory;
  payee: string | null;
  amount: number;
  /** The child it was for, or null for the patient. */
  childId: string | null;
  document: { id: string; title: string } | null;
  status: ReimbursementStatus;
  sentOn: string | null;
  reimbursedOn: string | null;
  reimbursed: number | null;
};

/** One year of expenses, and what the form needs. */
export type Expenses = {
  year: number;
  years: number[];
  totals: { paid: number; reimbursed: number; left: number; waiting: number };
  items: Expense[];
  children: { id: string; firstName: string }[];
  documents: { id: string; title: string; category: DocumentCategory }[];
};

/** `GET /stock-alerts`: the medicines a patient waits for, newest first. */
export type StockAlert = {
  createdAt: string;
  medicine: {
    id: string;
    name: string;
    molecule: string;
    dosage: string;
    form: string;
  };
};

export type ClinicKind = "clinic" | "hospital";
export type ClinicDepartment = {
  id: number;
  name: string;
  services: string | null;
};

/** A clinic or a hospital, as anyone sees it in the list. */
export type Clinic = {
  id: string;
  name: string;
  kind: ClinicKind;
  address: string;
  phone: string | null;
  presentation: string | null;
  city: { id: number; name: string; governorate: string };
  departments: ClinicDepartment[];
};

export type ClinicSearchResult = {
  total: number;
  page: number;
  pageSize: number;
  items: Clinic[];
};

export type ClinicDoctor = {
  id: string;
  firstName: string;
  lastName: string;
  photoId: string | null;
  specialty: { id: number; name: string };
  departmentId: number | null;
};
export type ClinicDetail = Clinic & { doctors: ClinicDoctor[] };

/** A clinic the account works for. */
export type OwnClinic = { id: string; name: string; city: { name: string } };

/** What the clinic's own account sees. */
export type ManagedClinic = Clinic & {
  doctors: (ClinicDoctor & {
    invitedAt: string;
    /** Null while the invitation waits. */
    acceptedAt: string | null;
    /** False: suspended or not verified now, so not on the public page. */
    visible: boolean;
  })[];
};

/** This week, per department. Null: doctors without a department. */
export type ClinicTotals = {
  from: string;
  to: string;
  departments: {
    id: number | null;
    name: string | null;
    confirmed: number;
    completed: number;
    cancelled: number;
    missed: number;
  }[];
};

/** A clinic, as a doctor who is invited or belongs to it sees it. */
export type DoctorClinic = {
  id: string;
  name: string;
  kind: ClinicKind;
  address: string;
  city: { name: string };
  department: string | null;
  invitedAt: string;
  acceptedAt: string | null;
};
export type DoctorClinics = {
  current: DoctorClinic | null;
  invitations: DoctorClinic[];
};
