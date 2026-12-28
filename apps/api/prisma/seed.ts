/**
 * Fake demo data. Every person here is invented.
 *
 * Safe to run again: accounts that already exist are left alone. The demo
 * appointments are rebuilt, so that their dates stay close to today, and what a
 * rehearsal of the demo left behind is removed.
 */
import { PrismaPg } from '@prisma/adapter-pg';
import {
  PrismaClient,
  type AppointmentStatus,
  type NotificationType,
  type Prisma,
  type ConsultationType,
  type Language,
} from '../src/generated/prisma/client.js';
import { toSearchText } from '../src/medicines/search-text.js';
import { simplePdf } from './demo/pdf.js';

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

const doctors: {
  key: string;
  languages: Language[];
  consultationTypes: ConsultationType[];
  firstName: string;
  lastName: string;
  specialty: string;
  city: string;
  verified: boolean;
}[] = [
  {
    key: 'amira',
    languages: ['ar', 'fr', 'en'],
    consultationTypes: ['clinic', 'home'],
    firstName: 'Amira',
    lastName: 'Demo-Trabelsi',
    specialty: 'Médecine générale',
    city: 'Tunis',
    verified: true,
  },
  {
    key: 'karim',
    languages: ['ar', 'fr'],
    consultationTypes: ['clinic'],
    firstName: 'Karim',
    lastName: 'Demo-Gharbi',
    specialty: 'Cardiologie',
    city: 'Ariana',
    verified: true,
  },
  {
    key: 'leila',
    languages: ['ar', 'fr', 'it'],
    consultationTypes: ['clinic', 'home'],
    firstName: 'Leila',
    lastName: 'Demo-Mansouri',
    specialty: 'Pédiatrie',
    city: 'Sousse',
    verified: true,
  },
  {
    key: 'nizar',
    languages: ['ar', 'fr', 'de'],
    consultationTypes: ['clinic'],
    firstName: 'Nizar',
    lastName: 'Demo-Chaabane',
    specialty: 'Dermatologie',
    city: 'Sfax',
    verified: true,
  },
  {
    key: 'rania',
    languages: ['ar', 'fr'],
    consultationTypes: ['clinic'],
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

/** Invented patients of the past months, so the statistics have something to show. */
const regulars = [
  ['Mehdi', 'Demo-Jaziri', '1968-03-17', 'Tunis'],
  ['Salma', 'Demo-Riahi', '1994-07-02', 'La Marsa'],
  ['Hatem', 'Demo-Zouari', '1959-12-11', 'Ariana'],
  ['Olfa', 'Demo-Mejri', '1981-05-26', 'Sousse'],
  ['Skander', 'Demo-Baccar', '1999-10-08', 'Sfax'],
  ['Rim', 'Demo-Guesmi', '1976-02-19', 'Tunis'],
  ['Anis', 'Demo-Toumi', '1988-08-31', 'Ben Arous'],
  ['Hela', 'Demo-Sassi', '2003-01-14', 'Nabeul'],
].map(([firstName, lastName, dateOfBirth, city], index) => ({
  key: `patient${index + 1}`,
  firstName,
  lastName,
  dateOfBirth,
  city,
}));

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

type PastAppointment = {
  doctor: string;
  patient: string;
  startsAt: Date;
  status: 'completed' | 'cancelled' | 'no_show';
};
/** The most a doctor gets in one past day. Eight in all: one per regular. */
const PAST_PER_DAY = { amira: 3, karim: 2, leila: 2, nizar: 1 };
/** Not 09:00 nor 09:30, which the other demo appointments use. */
const PAST_TIMES = ['10:00', '11:30', '15:00'];

/** A number from 0 to 1 that looks random, but is always the same for `n`. */
function scatter(n: number): number {
  let mixed = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  mixed = Math.imul(mixed ^ (mixed >>> 12), 0x297a2d39);
  return ((mixed ^ (mixed >>> 15)) >>> 0) / 2 ** 32;
}

/**
 * Appointments of the weekdays before today, always the same for a given day.
 * About one in eight is cancelled, and a few are missed.
 */
function pastAppointments(today: Date, days: number): PastAppointment[] {
  const result: PastAppointment[] = [];
  for (let back = days; back >= 1; back--) {
    const day = addDays(today, -back);
    if ([0, 6].includes(day.getUTCDay())) continue;
    const n = day.getTime() / DAY_MS;
    let place = 0;
    for (const [doctor, most] of Object.entries(PAST_PER_DAY)) {
      for (let k = 0; k < most; k++) {
        const patient = regulars[(n + place) % regulars.length].key;
        const share = scatter(n * 8 + place++);
        if (share < 0.35) continue; // nobody booked this time
        result.push({
          doctor,
          patient,
          startsAt: at(day, PAST_TIMES[k]),
          status:
            share < 0.43 ? 'cancelled' : share < 0.47 ? 'no_show' : 'completed',
        });
      }
    }
  }
  return result;
}

/** Invented pharmacies. Hours in minutes after midnight, Tunis time. */
const DAY_HOURS = [1, 2, 3, 4, 5]
  .flatMap((weekday) => [
    { weekday, opensAt: 8 * 60, closesAt: 13 * 60 },
    { weekday, opensAt: 15 * 60, closesAt: 19 * 60 + 30 },
  ])
  .concat({ weekday: 6, opensAt: 8 * 60, closesAt: 13 * 60 });
/** Open every night, 20:00 to 08:00: two rows a day. */
const NIGHT_HOURS = [1, 2, 3, 4, 5, 6, 7].flatMap((weekday) => [
  { weekday, opensAt: 0, closesAt: 8 * 60 },
  { weekday, opensAt: 20 * 60, closesAt: 24 * 60 },
]);
type Stock = 'available' | 'low' | 'out_of_stock';
const pharmacies: {
  name: string;
  city: string;
  address: string;
  phone: string;
  hours: typeof DAY_HOURS;
  /** Nights on duty, 20:00 to 08:00, counted in days from today. */
  dutyNights: number[];
  /** [brand, dosage, form, stock] */
  stock: [string, string, string, Stock][];
}[] = [
  {
    name: 'Pharmacie Centrale',
    city: 'Tunis',
    address: '12 avenue Habib Bourguiba',
    phone: '+216 71 000 101',
    hours: DAY_HOURS,
    dutyNights: [0, 7],
    stock: [
      ['Gastrofict', '20 mg', 'gélule', 'available'],
      ['Dolodemo', '1 g', 'comprimé', 'available'],
      ['Amoxidemo', '1 g', 'comprimé', 'low'],
      ['Salbudemo', '100 µg', 'spray', 'out_of_stock'],
    ],
  },
  {
    name: 'Pharmacie de Nuit Bab Saadoun',
    city: 'Tunis',
    address: '3 place Bab Saadoun',
    phone: '+216 71 000 102',
    hours: NIGHT_HOURS,
    dutyNights: [],
    stock: [
      ['Dolodemo', '1 g', 'comprimé', 'available'],
      ['Omedemo', '20 mg', 'gélule', 'available'],
      // No Salbudemo: no pharmacy has it, so the demo can show the stock alert.
    ],
  },
  {
    name: 'Pharmacie du Lac',
    city: 'Tunis',
    address: '5 rue du Lac Léman, Les Berges du Lac',
    phone: '+216 71 000 103',
    hours: DAY_HOURS,
    dutyNights: [1],
    stock: [
      ['Gastrofict', '20 mg', 'gélule', 'low'],
      ['Metfodemo', '850 mg', 'comprimé', 'available'],
    ],
  },
  {
    name: 'Pharmacie de la Plage',
    city: 'La Marsa',
    address: '8 avenue Taïeb Mhiri',
    phone: '+216 71 000 104',
    hours: DAY_HOURS,
    dutyNights: [0],
    stock: [['Lorademo', '10 mg', 'comprimé', 'available']],
  },
  {
    name: 'Pharmacie Ennasr',
    city: 'Ariana',
    address: '20 avenue Hédi Nouira, Ennasr 2',
    phone: '+216 70 000 105',
    hours: DAY_HOURS,
    dutyNights: [2],
    stock: [['Amlodemo', '5 mg', 'comprimé', 'available']],
  },
  {
    name: 'Pharmacie du Port',
    city: 'Sfax',
    address: '2 rue de la République',
    phone: '+216 74 000 106',
    hours: DAY_HOURS,
    dutyNights: [0],
    stock: [['Metfodemo', '850 mg', 'comprimé', 'low']],
  },
];
/** Same idea for the medical entries. */
function demoEntryId(n: number): string {
  return `00000000-0000-7000-8001-${String(n).padStart(12, '0')}`;
}

/** Sami's daughter, who has no account. */
const LINA_PROFILE_ID = '01a27b13-0000-7000-8000-0000000000c2';

/** An invented laboratory. Prices in millimes (1 dinar = 1000). */
const DEMO_CLINIC = {
  name: 'Clinique Démo Les Jasmins',
  city: 'Tunis',
  address: '8 avenue des Jasmins (adresse fictive)',
  phone: '+216 71 000 400',
  presentation:
    'Clinique inventée pour la démonstration : consultations sur rendez-vous, du lundi au samedi.',
  departments: [
    {
      name: 'Médecine générale',
      services: 'Consultations, certificats, suivi des maladies chroniques',
    },
    { name: 'Cardiologie', services: 'Consultations, électrocardiogramme' },
    { name: 'Pédiatrie', services: 'Suivi de l’enfant, vaccinations' },
  ],
};

const DEMO_LAB = {
  name: 'Laboratoire Démo Pasteur',
  city: 'Tunis',
  address: '12 rue des Analyses (adresse fictive)',
  phone: '+216 71 000 300',
  services: [
    {
      name: 'Numération formule sanguine',
      priceMillimes: 12_000,
      delayDays: 1,
    },
    { name: 'Glycémie à jeun', priceMillimes: 5_000, delayDays: 1 },
    { name: 'Bilan lipidique', priceMillimes: 25_000, delayDays: 2 },
    { name: 'Vitamine D', priceMillimes: 45_000, delayDays: 4 },
  ],
} as const;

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
            languages: doctor.languages,
            consultationTypes: doctor.consultationTypes,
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
            languages: doctor.languages,
            consultationTypes: doctor.consultationTypes,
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
  for (const patient of [...patients, ...regulars]) {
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

  // What a rehearsal left behind goes too: the appointments of the demo
  // patients with the demo doctors, and the summaries written for them.
  const demoDoctors = [...doctorIds.values()];
  const demoPatientIds = [
    ...[...patientIds.values()].map(({ profileId }) => profileId),
    LINA_PROFILE_ID,
  ];
  await tx.medicalEntry.deleteMany({
    where: {
      kind: 'consultation',
      patientId: { in: demoPatientIds },
      authorId: { in: demoDoctors.map(({ userId }) => userId) },
    },
  });
  // Their notifications and private notes are removed with them (ON DELETE
  // CASCADE).
  await tx.appointment.deleteMany({
    where: {
      doctorId: { in: demoDoctors.map(({ profileId }) => profileId) },
      patientId: { in: demoPatientIds },
    },
  });
  // The stock alerts and their notices too, so the demo can ask again.
  await tx.stockAlert.deleteMany({
    where: { patientId: { in: demoPatientIds } },
  });
  await tx.notification.deleteMany({
    where: {
      type: 'stock_back',
      user: { patientProfile: { id: { in: demoPatientIds } } },
    },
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
        // Ten minutes early, but never later than now: in the waiting list, the
        // next patient to arrive must come after.
        checkedInAt:
          demo.status === 'checked_in'
            ? new Date(Math.min(startsAt.getTime() - 10 * 60_000, Date.now()))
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

  // Three months of past appointments. Times that someone else really booked
  // are left alone: the database refuses two accepted ones at the same time.
  const past = pastAppointments(today, 89);
  const taken = await tx.appointment.findMany({
    where: {
      doctorId: { in: demoDoctors.map(({ profileId }) => profileId) },
      startsAt: { gte: addDays(today, -90), lt: today },
    },
    select: { doctorId: true, startsAt: true, endsAt: true },
  });
  const pastRows = past
    .map(({ doctor, patient, startsAt, status }) => ({
      doctorId: doctorIds.get(doctor)!.profileId,
      patientId: patientIds.get(patient)!.profileId,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 30 * 60_000),
      status,
      createdAt: addDays(startsAt, -4),
      ...(status === 'completed' && {
        checkedInAt: new Date(startsAt.getTime() - 10 * 60_000),
        startedAt: startsAt,
        completedAt: new Date(startsAt.getTime() + 25 * 60_000),
      }),
    }))
    .filter(
      (row) =>
        !taken.some(
          (other) =>
            other.doctorId === row.doctorId &&
            other.startsAt < row.endsAt &&
            other.endsAt > row.startsAt,
        ),
    );
  await tx.appointment.createMany({ data: pastRows });

  // Sami's record: two entries of his own, one by Dr Amira, shared with her.
  const samiIds = patientIds.get('sami')!;
  const amiraIds = doctorIds.get('amira')!;
  const entries: Omit<Prisma.MedicalEntryUncheckedCreateInput, 'patientId'>[] =
    [
      {
        kind: 'condition',
        title: 'Asthme',
        details: 'Inhalateur en cas de crise.',
        occurredOn: new Date('2012-09-01'),
        source: 'patient',
        authorId: samiIds.userId,
      },
      {
        kind: 'vaccination',
        title: 'Grippe saisonnière',
        dose: '1 dose',
        occurredOn: new Date('2026-10-15'),
        source: 'patient',
        authorId: samiIds.userId,
      },
      {
        kind: 'allergy',
        title: 'Pénicilline',
        reaction: 'Urticaire',
        severity: 'moderate',
        occurredOn: new Date('2019-04-20'),
        source: 'doctor',
        authorId: amiraIds.userId,
      },
    ];
  // Corrections made in the browser point to these; they let go (SET NULL).
  await tx.medicalEntry.deleteMany({
    where: { id: { in: entries.map((_, i) => demoEntryId(i + 1)) } },
  });
  for (const [index, entry] of entries.entries()) {
    await tx.medicalEntry.create({
      data: {
        ...entry,
        id: demoEntryId(index + 1),
        patientId: samiIds.profileId,
      },
    });
  }
  const openShare = {
    patientId: samiIds.profileId,
    doctorId: amiraIds.profileId,
    revokedAt: null,
  };
  if (!(await tx.recordShare.findFirst({ where: openShare }))) {
    await tx.recordShare.create({
      data: { patientId: samiIds.profileId, doctorId: amiraIds.profileId },
    });
  }

  // Sami's daughter has no account. Ines lets him help, but not see her record.
  const linaUser = '01a27b13-0000-7000-8000-0000000000c1';
  await tx.user.upsert({
    where: { id: linaUser },
    create: {
      id: linaUser,
      firstName: 'Lina',
      lastName: 'Demo-Ayari',
      roles: { create: { role: 'patient' } },
      patientProfile: {
        create: { id: LINA_PROFILE_ID, dateOfBirth: new Date('2018-05-04') },
      },
    },
    update: { status: 'active' },
  });
  const demoLinks = [
    {
      patientId: LINA_PROFILE_ID,
      kind: 'guardian' as const,
      relationship: 'parent' as const,
      canRecord: true,
    },
    {
      patientId: patientIds.get('ines')!.profileId,
      kind: 'caregiver' as const,
      relationship: 'sibling' as const,
      canRecord: false,
    },
  ];
  for (const link of demoLinks) {
    const found = await tx.familyLink.findFirst({
      where: {
        patientId: link.patientId,
        memberId: samiIds.userId,
        status: { not: 'ended' },
      },
    });
    const data = {
      ...link,
      status: 'active' as const,
      canAppointments: true,
      canTreatments: true,
      acceptedAt: new Date(),
    };
    if (found) {
      await tx.familyLink.update({ where: { id: found.id }, data });
    } else {
      await tx.familyLink.create({
        data: { ...data, memberId: samiIds.userId },
      });
    }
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

  // Sami's treatments, made again on every run. One is out of stock and
  // almost finished, so the warning shows at once.
  const sami = patientIds.get('sami')!.profileId;
  const started = addDays(today, -3);
  const demoTreatments = [
    {
      medicine: ['Gastrofict', '20 mg', 'gélule'],
      dose: '1 gélule',
      times: [7 * 60 + 30],
      instructions: 'Le matin, avant le petit-déjeuner',
      unitsLeft: 3,
    },
    {
      medicine: ['Dolodemo', '1 g', 'comprimé'],
      dose: '1 comprimé',
      times: [8 * 60, 14 * 60, 20 * 60],
      instructions: 'Si la douleur revient, sans dépasser 3 par jour',
      unitsLeft: 24,
    },
  ] as const;
  const demoNames = demoTreatments.map(
    ({ medicine: [name, dosage] }) => `${name} ${dosage}`,
  );
  await tx.treatment.deleteMany({
    where: { patientId: sami, name: { in: demoNames } },
  });
  for (const {
    medicine: [name, dosage, form],
    ...treatment
  } of demoTreatments) {
    const medicine = await tx.medicine.findUniqueOrThrow({
      where: { name_dosage_form: { name, dosage, form } },
    });
    await tx.treatment.create({
      data: {
        ...treatment,
        times: [...treatment.times],
        name: `${name} ${dosage}`,
        patientId: sami,
        medicineId: medicine.id,
        startDate: started,
      },
    });
  }

  // Pharmacies: deleted and made again, so the duties follow today's date.
  // Deleting a pharmacy also deletes its hours, duties, stock and staff links.
  await tx.pharmacy.deleteMany({
    where: {
      OR: pharmacies.map(({ name, city }) => ({
        name,
        cityId: cityIds.get(city)!,
      })),
    },
  });
  const pharmacist = await tx.user.upsert({
    where: { email: 'pharmacie@carelink.test' },
    create: {
      email: 'pharmacie@carelink.test',
      passwordHash: DEMO_PASSWORD_HASH,
      firstName: 'Demo',
      lastName: 'Pharmacien',
      roles: { create: { role: 'pharmacist' } },
    },
    update: { status: 'active' },
  });
  for (const [index, demo] of pharmacies.entries()) {
    const stock = [];
    for (const [name, dosage, form, status] of demo.stock) {
      const medicine = await tx.medicine.findUniqueOrThrow({
        where: { name_dosage_form: { name, dosage, form } },
      });
      stock.push({ medicineId: medicine.id, status });
    }
    await tx.pharmacy.create({
      data: {
        name: demo.name,
        cityId: cityIds.get(demo.city)!,
        address: demo.address,
        phone: demo.phone,
        hours: { create: demo.hours },
        duties: {
          create: demo.dutyNights.map((night) => {
            // 20:00 in Tunis is 19:00 UTC.
            const startsAt = new Date(
              today.getTime() + night * DAY_MS + 19 * 60 * 60 * 1000,
            );
            return {
              startsAt,
              endsAt: new Date(startsAt.getTime() + 12 * 60 * 60 * 1000),
            };
          }),
        },
        stock: { create: stock },
        // The demo pharmacist works in the first pharmacy.
        staff: index === 0 ? { create: { userId: pharmacist.id } } : undefined,
      },
    });
  }

  // A laboratory, deleted and made again with its services; Sami allows it,
  // and the invented lab result below is the one it sent. Deleting the lab
  // also deletes its staff link, services and patient links.
  await tx.lab.deleteMany({
    where: { name: DEMO_LAB.name, cityId: cityIds.get(DEMO_LAB.city)! },
  });
  const labUser = await tx.user.upsert({
    where: { email: 'labo@carelink.test' },
    create: {
      email: 'labo@carelink.test',
      passwordHash: DEMO_PASSWORD_HASH,
      firstName: 'Demo',
      lastName: 'Laboratoire',
      roles: { create: { role: 'lab' } },
    },
    update: { status: 'active' },
  });
  const demoLab = await tx.lab.create({
    data: {
      name: DEMO_LAB.name,
      cityId: cityIds.get(DEMO_LAB.city)!,
      address: DEMO_LAB.address,
      phone: DEMO_LAB.phone,
      services: { create: [...DEMO_LAB.services] },
      staff: { create: { userId: labUser.id } },
      patients: { create: { patientId: sami } },
    },
  });

  // A clinic, deleted and made again: Dr Amira belongs to it, Dr Karim is
  // invited. Deleting it also deletes its departments and links.
  await tx.clinic.deleteMany({
    where: { name: DEMO_CLINIC.name, cityId: cityIds.get(DEMO_CLINIC.city)! },
  });
  const clinicUser = await tx.user.upsert({
    where: { email: 'clinique@carelink.test' },
    create: {
      email: 'clinique@carelink.test',
      passwordHash: DEMO_PASSWORD_HASH,
      firstName: 'Demo',
      lastName: 'Clinique',
      roles: { create: { role: 'clinic' } },
    },
    update: { status: 'active' },
  });
  // Their answers to earlier demos, in case they joined another clinic.
  await tx.clinicDoctor.deleteMany({
    where: {
      doctorId: {
        in: ['amira', 'karim'].map((key) => doctorIds.get(key)!.profileId),
      },
    },
  });
  await tx.notification.deleteMany({
    where: {
      type: { in: ['clinic_invitation', 'clinic_update'] },
      userId: {
        in: [
          clinicUser.id,
          ...[...doctorIds.values()].map(({ userId }) => userId),
        ],
      },
    },
  });
  const { departments, city: clinicCity, ...clinicFields } = DEMO_CLINIC;
  const demoClinic = await tx.clinic.create({
    data: {
      ...clinicFields,
      cityId: cityIds.get(clinicCity)!,
      staff: { create: { userId: clinicUser.id } },
      departments: { create: departments },
    },
    include: { departments: true },
  });
  const departmentId = (name: string) =>
    demoClinic.departments.find((one) => one.name === name)!.id;
  await tx.clinicDoctor.createMany({
    data: [
      {
        clinicId: demoClinic.id,
        doctorId: doctorIds.get('amira')!.profileId,
        departmentId: departmentId('Médecine générale'),
        invitedAt: addDays(today, -32),
        acceptedAt: addDays(today, -30),
      },
      {
        clinicId: demoClinic.id,
        doctorId: doctorIds.get('karim')!.profileId,
        departmentId: departmentId('Cardiologie'),
      },
    ],
  });
  await tx.notification.create({
    data: {
      userId: doctorIds.get('karim')!.userId,
      type: 'clinic_invitation',
      content: `${DEMO_CLINIC.name} vous invite à rejoindre ses médecins.`,
    },
  });

  // Sami's documents, made again on every run: an invented lab result,
  // shared with Dr Amira.
  // It was sent by the demo laboratory.
  const demoTitles = ['Analyse de sang (fictive)'];
  await tx.document.deleteMany({
    where: { patientId: sami, title: { in: demoTitles } },
  });
  const labResult = simplePdf([
    'CareLink - DOCUMENT FICTIF (donnees inventees)',
    '',
    'Laboratoire Demo - Analyse de sang',
    'Patient : Sami Demo',
    'Glycemie a jeun : 0,95 g/L (valeurs usuelles 0,70 - 1,10)',
    'Cholesterol total : 1,80 g/L',
  ]);
  await tx.document.create({
    data: {
      patientId: sami,
      title: demoTitles[0],
      category: 'lab_result',
      documentDate: addDays(today, -10),
      mimeType: 'application/pdf',
      sizeBytes: labResult.length,
      content: { create: { data: new Uint8Array(labResult) } },
      labId: demoLab.id,
      shares: { create: { doctorId: doctorIds.get('amira')!.profileId } },
    },
  });

  // Sami's expenses, all made again on every run, with an invented invoice.
  const invoiceTitle = 'Facture du laboratoire (fictive)';
  const daysAgo = (days: number) => addDays(today, -days);
  await tx.expense.deleteMany({ where: { patientId: sami } });
  await tx.document.deleteMany({
    where: { patientId: sami, title: invoiceTitle },
  });
  const invoicePdf = simplePdf([
    'CareLink - DOCUMENT FICTIF (donnees inventees)',
    '',
    'Laboratoire Demo Pasteur - Facture',
    'Patient : Sami Demo',
    'Glycemie a jeun, bilan lipidique',
    'Total paye : 30,000 DT',
  ]);
  const invoice = await tx.document.create({
    data: {
      patientId: sami,
      title: invoiceTitle,
      category: 'invoice',
      documentDate: daysAgo(10),
      mimeType: 'application/pdf',
      sizeBytes: invoicePdf.length,
      content: { create: { data: new Uint8Array(invoicePdf) } },
    },
  });
  const demoExpenses: Omit<Prisma.ExpenseUncheckedCreateInput, 'patientId'>[] =
    [
      {
        spentOn: daysAgo(60),
        category: 'consultation',
        payee: 'Dr Amira Demo-Trabelsi',
        amountMillimes: 50_000,
        status: 'reimbursed',
        sentOn: daysAgo(55),
        reimbursedOn: daysAgo(30),
        reimbursedMillimes: 35_000,
      },
      {
        spentOn: daysAgo(58),
        category: 'medicines',
        payee: 'Pharmacie Centrale',
        amountMillimes: 23_450,
        status: 'refused',
        sentOn: daysAgo(55),
      },
      {
        spentOn: daysAgo(10),
        category: 'analyses',
        payee: DEMO_LAB.name,
        amountMillimes: 30_000,
        status: 'sent',
        sentOn: daysAgo(6),
        documentId: invoice.id,
      },
      {
        spentOn: daysAgo(4),
        category: 'consultation',
        payee: 'Dr Leila Demo-Mansouri',
        amountMillimes: 60_000,
        status: 'to_send',
        childId: LINA_PROFILE_ID,
      },
    ];
  await tx.expense.createMany({
    data: demoExpenses.map((expense) => ({ ...expense, patientId: sami })),
  });

  // Dr Amira's calendar: a congress in three weeks, and her private note on
  // Walid's last consultation, with a follow-up next week. Invented.
  const amira = doctorIds.get('amira')!.profileId;
  const congress = { startsOn: addDays(today, 21), endsOn: addDays(today, 23) };
  await tx.doctorTimeOff.deleteMany({
    where: {
      doctorId: amira,
      startsOn: { lte: congress.endsOn },
      endsOn: { gte: congress.startsOn },
    },
  });
  await tx.doctorTimeOff.create({
    data: { doctorId: amira, ...congress, reason: 'Congrès de cardiologie' },
  });
  // The note goes with its appointment, which is made again above.
  await tx.consultationNote.create({
    data: {
      appointmentId: demoAppointmentId(5),
      doctorId: amira,
      text: 'Patient venu pour un contrôle (note fictive). Revoir dans une semaine.',
      followUpOn: addDays(today, 7),
    },
  });

  return {
    doctors: doctors.length,
    patients: patients.length + regulars.length,
    appointments: appointments.length + pastRows.length,
    medicines: medicines.length,
    treatments: demoTreatments.length,
    pharmacies: pharmacies.length,
    labs: 1,
    clinics: 1,
    documents: demoTitles.length + 1,
    expenses: demoExpenses.length,
    timeOff: 1,
    notes: 1,
    medicalEntries: entries.length,
    familyLinks: demoLinks.length,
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
