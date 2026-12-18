/**
 * Fake demo data. Every person here is invented.
 *
 * Safe to run again: accounts that already exist are left alone, and only the
 * demo appointments are rebuilt, so that their dates stay close to today.
 */
import { PrismaPg } from '@prisma/adapter-pg';
import {
  PrismaClient,
  type AppointmentStatus,
  type NotificationType,
  type Prisma,
} from '../src/generated/prisma/client.js';
import { toSearchText } from '../src/medicines/search-text.js';

/** argon2id hash of the shared demo password: CareLink123! */
const DEMO_PASSWORD_HASH =
  '$argon2id$v=19$m=65536,t=3,p=4$tUGtbeblGRl9R4b57AEtnQ$VTI93PxP75vOcJKctx7+K2KSsGRSny9bBqqvxtnWLdI';

const DAY_MS = 24 * 60 * 60 * 1000;
const TUNIS_OFFSET_MS = 60 * 60 * 1000; // UTC+1 all year, no daylight saving

const cities = [
  { name: 'Tunis', nameAr: 'تونس', governorate: 'Tunis' },
  { name: 'La Marsa', nameAr: 'المرسى', governorate: 'Tunis' },
  { name: 'Ariana', nameAr: 'أريانة', governorate: 'Ariana' },
  { name: 'Ben Arous', nameAr: 'بن عروس', governorate: 'Ben Arous' },
  { name: 'Nabeul', nameAr: 'نابل', governorate: 'Nabeul' },
  { name: 'Bizerte', nameAr: 'بنزرت', governorate: 'Bizerte' },
  { name: 'Sousse', nameAr: 'سوسة', governorate: 'Sousse' },
  { name: 'Monastir', nameAr: 'المنستير', governorate: 'Monastir' },
  { name: 'Kairouan', nameAr: 'القيروان', governorate: 'Kairouan' },
  { name: 'Sfax', nameAr: 'صفاقس', governorate: 'Sfax' },
  { name: 'Gabès', nameAr: 'قابس', governorate: 'Gabès' },
  { name: 'Gafsa', nameAr: 'قفصة', governorate: 'Gafsa' },
];

/** Real molecules, but invented brands and invented stock. */
const medicines = [
  ['Amoxidemo', 'Amoxicilline', '1 g', 'comprimé', 'out_of_stock'],
  ['Moxifict', 'Amoxicilline', '1 g', 'comprimé', 'available'],
  ['Amoxitest', 'Amoxicilline', '1 g', 'comprimé', 'low'],
  ['Amoxidemo', 'Amoxicilline', '500 mg', 'gélule', 'available'],
  ['Dolodemo', 'Paracétamol', '500 mg', 'comprimé', 'available'],
  ['Paratest', 'Paracétamol', '500 mg', 'comprimé', 'available'],
  ['Fictidol', 'Paracétamol', '500 mg', 'comprimé', 'low'],
  ['Dolodemo', 'Paracétamol', '1 g', 'comprimé', 'available'],
  ['Amlodemo', 'Amlodipine', '5 mg', 'comprimé', 'low'],
  ['Tensifict', 'Amlodipine', '5 mg', 'comprimé', 'available'],
  ['Amlodemo', 'Amlodipine', '10 mg', 'comprimé', 'available'],
  ['Metfodemo', 'Metformine', '850 mg', 'comprimé', 'out_of_stock'],
  ['Glucotest', 'Metformine', '850 mg', 'comprimé', 'low'],
  ['Omedemo', 'Oméprazole', '20 mg', 'gélule', 'available'],
  ['Gastrofict', 'Oméprazole', '20 mg', 'gélule', 'out_of_stock'],
  ['Lorademo', 'Loratadine', '10 mg', 'comprimé', 'available'],
  ['Salbudemo', 'Salbutamol', '100 µg', 'spray', 'out_of_stock'],
] as const;

const specialties = [
  { name: 'Médecine générale', nameAr: 'طب عام' },
  { name: 'Cardiologie', nameAr: 'أمراض القلب' },
  { name: 'Dermatologie', nameAr: 'الأمراض الجلدية' },
  { name: 'Pédiatrie', nameAr: 'طب الأطفال' },
  { name: 'Gynécologie', nameAr: 'أمراض النساء' },
  { name: 'Ophtalmologie', nameAr: 'طب العيون' },
  { name: 'Dentisterie', nameAr: 'طب الأسنان' },
];

const doctors = [
  {
    key: 'amira',
    firstName: 'Amira',
    lastName: 'Demo-Trabelsi',
    specialty: 'Médecine générale',
    city: 'Tunis',
    verified: true,
  },
  {
    key: 'karim',
    firstName: 'Karim',
    lastName: 'Demo-Gharbi',
    specialty: 'Cardiologie',
    city: 'Ariana',
    verified: true,
  },
  {
    key: 'leila',
    firstName: 'Leila',
    lastName: 'Demo-Mansouri',
    specialty: 'Pédiatrie',
    city: 'Sousse',
    verified: true,
  },
  {
    key: 'nizar',
    firstName: 'Nizar',
    lastName: 'Demo-Chaabane',
    specialty: 'Dermatologie',
    city: 'Sfax',
    verified: true,
  },
  {
    key: 'rania',
    firstName: 'Rania',
    lastName: 'Demo-Khelifi',
    specialty: 'Ophtalmologie',
    city: 'Nabeul',
    verified: false,
  },
];

const patients = [
  {
    key: 'sami',
    firstName: 'Sami',
    lastName: 'Demo-Ayari',
    dateOfBirth: '1990-04-12',
    city: 'Tunis',
  },
  {
    key: 'ines',
    firstName: 'Ines',
    lastName: 'Demo-Bouzid',
    dateOfBirth: '1985-09-30',
    city: 'Ben Arous',
  },
  {
    key: 'walid',
    firstName: 'Walid',
    lastName: 'Demo-Hamdi',
    dateOfBirth: '1972-01-08',
    city: 'Ariana',
  },
  {
    key: 'nour',
    firstName: 'Nour',
    lastName: 'Demo-Saidi',
    dateOfBirth: '2001-11-21',
    city: 'Sousse',
  },
];

/** Monday to Friday, 09:00-12:00 and 14:00-17:00, in 30-minute slots. */
const weeklySchedule = [1, 2, 3, 4, 5].flatMap((weekday) => [
  { weekday, startMinute: 9 * 60, endMinute: 12 * 60 },
  { weekday, startMinute: 14 * 60, endMinute: 17 * 60 },
]);

/** Midnight UTC of today's date in Tunis. */
function tunisToday(): Date {
  const local = new Date(Date.now() + TUNIS_OFFSET_MS);
  return new Date(Math.floor(local.getTime() / DAY_MS) * DAY_MS);
}

/** `day` itself if it is a weekday, otherwise the nearest one in that direction. */
function weekdayFrom(day: Date, direction: 1 | -1): Date {
  let result = day;
  while ([0, 6].includes(result.getUTCDay())) {
    result = new Date(result.getTime() + direction * DAY_MS);
  }
  return result;
}

function addDays(day: Date, days: number): Date {
  return new Date(day.getTime() + days * DAY_MS);
}

/** Turns a Tunis wall-clock time such as "09:30" into a UTC instant. */
function at(day: Date, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(
    day.getTime() + (hours * 60 + minutes) * 60_000 - TUNIS_OFFSET_MS,
  );
}

/** Fixed ids let the next run find and replace its own appointments. */
function demoAppointmentId(n: number): string {
  return `00000000-0000-7000-8000-${String(n).padStart(12, '0')}`;
}

/** Same idea for the medical entries. */
function demoEntryId(n: number): string {
  return `00000000-0000-7000-8001-${String(n).padStart(12, '0')}`;
}

async function seed(tx: Prisma.TransactionClient) {
  const cityIds = new Map<string, number>();
  for (const city of cities) {
    const { name, governorate } = city;
    const row = await tx.city.upsert({
      where: { name_governorate: { name, governorate } },
      create: city,
      update: {},
    });
    cityIds.set(name, row.id);
  }

  const specialtyIds = new Map<string, number>();
  for (const specialty of specialties) {
    const row = await tx.specialty.upsert({
      where: { name: specialty.name },
      create: specialty,
      update: {},
    });
    specialtyIds.set(specialty.name, row.id);
  }

  const staffIds = new Map<string, string>();
  for (const role of ['admin', 'secretary'] as const) {
    const user = await tx.user.upsert({
      where: { email: `${role}@carelink.test` },
      create: {
        email: `${role}@carelink.test`,
        passwordHash: DEMO_PASSWORD_HASH,
        firstName: 'Demo',
        lastName: role === 'admin' ? 'Admin' : 'Secretary',
        roles: { create: { role } },
      },
      // The admin page can suspend demo accounts: seeding again restores them.
      update: { status: 'active' },
    });
    staffIds.set(role, user.id);
  }

  const doctorIds = new Map<string, { profileId: string; userId: string }>();
  for (const [index, doctor] of doctors.entries()) {
    const email = `dr.${doctor.key}@carelink.test`;
    const user = await tx.user.upsert({
      where: { email },
      create: {
        email,
        passwordHash: DEMO_PASSWORD_HASH,
        firstName: doctor.firstName,
        lastName: doctor.lastName,
        roles: { create: { role: 'doctor' } },
        doctorProfile: {
          create: {
            specialtyId: specialtyIds.get(doctor.specialty)!,
            cityId: cityIds.get(doctor.city)!,
            licenseNumber: `FAKE-${String(index + 1).padStart(4, '0')}`,
            verificationStatus: doctor.verified ? 'verified' : 'pending',
            bio: `Profil fictif : ${doctor.specialty} à ${doctor.city}.`,
            clinicAddress: `Cabinet fictif, ${doctor.city}`,
            availabilities: { create: weeklySchedule },
          },
        },
      },
      // Seeding again also undoes what the admin page changed on demo doctors.
      update: {
        status: 'active',
        doctorProfile: {
          update: {
            verificationStatus: doctor.verified ? 'verified' : 'pending',
          },
        },
      },
      include: { doctorProfile: true },
    });
    doctorIds.set(doctor.key, {
      profileId: user.doctorProfile!.id,
      userId: user.id,
    });
  }

  // One secretary for two doctors.
  for (const key of ['amira', 'karim']) {
    const link = {
      doctorId: doctorIds.get(key)!.profileId,
      secretaryId: staffIds.get('secretary')!,
    };
    await tx.doctorSecretary.upsert({
      where: { doctorId_secretaryId: link },
      create: link,
      update: {},
    });
  }

  const patientIds = new Map<string, { profileId: string; userId: string }>();
  for (const patient of patients) {
    const email = `${patient.key}@carelink.test`;
    const user = await tx.user.upsert({
      where: { email },
      create: {
        email,
        passwordHash: DEMO_PASSWORD_HASH,
        firstName: patient.firstName,
        lastName: patient.lastName,
        roles: { create: { role: 'patient' } },
        patientProfile: {
          create: {
            dateOfBirth: new Date(patient.dateOfBirth),
            cityId: cityIds.get(patient.city)!,
          },
        },
      },
      update: { status: 'active' },
      include: { patientProfile: true },
    });
    patientIds.set(patient.key, {
      profileId: user.patientProfile!.id,
      userId: user.id,
    });
  }

  const today = tunisToday();
  const current = weekdayFrom(today, 1);
  const next = weekdayFrom(addDays(current, 1), 1);
  const previous = weekdayFrom(addDays(today, -1), -1);
  const isToday = current.getTime() === today.getTime();

  type DemoAppointment = {
    doctor: string;
    patient: string;
    day: Date;
    time: string;
    status: AppointmentStatus;
    /** Number of the demo appointment that this one replaces. */
    replaces?: number;
  };
  const appointments: DemoAppointment[] = [
    {
      doctor: 'amira',
      patient: 'sami',
      day: current,
      time: '09:00',
      status: isToday ? 'checked_in' : 'confirmed',
    },
    {
      doctor: 'amira',
      patient: 'ines',
      day: current,
      time: '09:30',
      status: 'confirmed',
    },
    // Two requests for the same slot: only one of them can be confirmed.
    {
      doctor: 'amira',
      patient: 'walid',
      day: current,
      time: '10:00',
      status: 'pending',
    },
    {
      doctor: 'amira',
      patient: 'nour',
      day: current,
      time: '10:00',
      status: 'pending',
    },
    {
      doctor: 'amira',
      patient: 'walid',
      day: previous,
      time: '09:00',
      status: 'completed',
    },
    {
      doctor: 'amira',
      patient: 'nour',
      day: previous,
      time: '09:30',
      status: 'no_show',
    },
    {
      doctor: 'karim',
      patient: 'sami',
      day: current,
      time: '14:00',
      status: 'rescheduled',
    },
    {
      doctor: 'karim',
      patient: 'sami',
      day: next,
      time: '14:00',
      status: 'confirmed',
      replaces: 7,
    },
    {
      doctor: 'leila',
      patient: 'nour',
      day: next,
      time: '11:00',
      status: 'cancelled',
    },
  ];

  const notificationTypes: Partial<
    Record<AppointmentStatus, NotificationType>
  > = {
    pending: 'appointment_requested',
    confirmed: 'appointment_confirmed',
    cancelled: 'appointment_cancelled',
    rescheduled: 'appointment_rescheduled',
  };
  const contents: Partial<Record<NotificationType, string>> = {
    appointment_requested: 'Nouvelle demande de rendez-vous.',
    appointment_confirmed: 'Votre rendez-vous est confirmé.',
    appointment_cancelled: 'Votre rendez-vous a été annulé.',
    appointment_rescheduled: 'Votre rendez-vous a été déplacé.',
  };

  // Their notifications are removed with them (ON DELETE CASCADE).
  await tx.appointment.deleteMany({
    where: { id: { in: appointments.map((_, i) => demoAppointmentId(i + 1)) } },
  });

  for (const [index, demo] of appointments.entries()) {
    const doctor = doctorIds.get(demo.doctor)!;
    const patient = patientIds.get(demo.patient)!;
    const startsAt = at(demo.day, demo.time);
    const type = notificationTypes[demo.status];
    await tx.appointment.create({
      data: {
        id: demoAppointmentId(index + 1),
        doctorId: doctor.profileId,
        patientId: patient.profileId,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 30 * 60_000),
        status: demo.status,
        // Ten minutes early.
        checkedInAt:
          demo.status === 'checked_in'
            ? new Date(startsAt.getTime() - 10 * 60_000)
            : null,
        rescheduledFromId: demo.replaces
          ? demoAppointmentId(demo.replaces)
          : null,
        // A request goes to the doctor, every other update to the patient.
        notifications: type && {
          create: {
            type,
            content: contents[type]!,
            userId: demo.status === 'pending' ? doctor.userId : patient.userId,
          },
        },
      },
    });
  }

  // Sami's record: two entries of his own, one by Dr Amira, shared with her.
  const sami = patientIds.get('sami')!;
  const amira = doctorIds.get('amira')!;
  const entries: Omit<Prisma.MedicalEntryUncheckedCreateInput, 'patientId'>[] =
    [
      {
        kind: 'condition',
        title: 'Asthme',
        details: 'Inhalateur en cas de crise.',
        occurredOn: new Date('2012-09-01'),
        source: 'patient',
        authorId: sami.userId,
      },
      {
        kind: 'vaccination',
        title: 'Grippe saisonnière',
        dose: '1 dose',
        occurredOn: new Date('2026-10-15'),
        source: 'patient',
        authorId: sami.userId,
      },
      {
        kind: 'allergy',
        title: 'Pénicilline',
        reaction: 'Urticaire',
        severity: 'moderate',
        occurredOn: new Date('2019-04-20'),
        source: 'doctor',
        authorId: amira.userId,
      },
    ];
  // Corrections made in the browser point to these; they let go (SET NULL).
  await tx.medicalEntry.deleteMany({
    where: { id: { in: entries.map((_, i) => demoEntryId(i + 1)) } },
  });
  for (const [index, entry] of entries.entries()) {
    await tx.medicalEntry.create({
      data: { ...entry, id: demoEntryId(index + 1), patientId: sami.profileId },
    });
  }
  const openShare = {
    patientId: sami.profileId,
    doctorId: amira.profileId,
    revokedAt: null,
  };
  if (!(await tx.recordShare.findFirst({ where: openShare }))) {
    await tx.recordShare.create({
      data: { patientId: sami.profileId, doctorId: amira.profileId },
    });
  }

  for (const [name, molecule, dosage, form, stock] of medicines) {
    const stockNow = { stock, stockUpdatedAt: new Date() };
    await tx.medicine.upsert({
      where: { name_dosage_form: { name, dosage, form } },
      create: {
        name,
        molecule,
        dosage,
        form,
        searchText: toSearchText(name, molecule),
        ...stockNow,
      },
      update: stockNow,
    });
  }

  return {
    doctors: doctors.length,
    patients: patients.length,
    appointments: appointments.length,
    medicines: medicines.length,
    medicalEntries: entries.length,
  };
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is missing. Run `neon init` in the repo root.');
}
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});
try {
  // All or nothing. The generous timeout is for a remote database.
  const counts = await prisma.$transaction(seed, { timeout: 120_000 });
  console.log('Seeded fake data:', counts);
} finally {
  await prisma.$disconnect();
}
