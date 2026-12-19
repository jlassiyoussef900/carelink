import type { AuthUser } from '../src/common/current-user.js';
import { AvailabilityService } from '../src/availability/availability.service.js';
import type {
  AppointmentStatus,
  Prisma,
  Role,
} from '../src/generated/prisma/client.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anId = crypto.randomUUID();

describe('doctor calendar requests', () => {
  it('is for doctors only', async () => {
    const nobody = await startApi({});
    await nobody.get('/doctors/me/calendar').expect(401);
    const patient = await startApi({}, { id: anId, roles: ['patient'] });
    await patient.get('/doctors/me/calendar').expect(403);
    await patient.get('/doctors/me/time-off').expect(403);
    await patient
      .put(`/doctors/me/notes/${anId}`)
      .send({ text: 'x' })
      .expect(403);
    await patient.get('/doctors/me/follow-ups').expect(403);
    await patient.get('/doctors/me/patient-list').expect(403);
    const secretary = await startApi({}, { id: anId, roles: ['secretary'] });
    await secretary.get('/doctors/me/calendar').expect(403);
  });

  it.each([
    { startsOn: '2030-01-09', endsOn: '2030-01-08' },
    { startsOn: '2030-02-30', endsOn: '2030-03-01' },
    { startsOn: '2030-01-08', endsOn: '2030-01-09', extra: 1 },
  ])('refuses the days off %j', async (body) => {
    const doctor = await startApi({}, { id: anId, roles: ['doctor'] });
    await doctor.post('/doctors/me/time-off').send(body).expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('doctor calendar', () => {
  const rolledBack = useRolledBack();

  async function setup(tx: Prisma.TransactionClient) {
    const name = crypto.randomUUID();
    const account = (role: Role, lastName: string) => ({
      email: `${crypto.randomUUID()}@test.invalid`,
      passwordHash: 'x',
      firstName: 'Test',
      lastName,
      roles: { create: { role } },
    });
    const specialty = await tx.specialty.create({ data: { name } });
    const city = await tx.city.create({ data: { name, governorate: name } });
    const newDoctor = (lastName: string) =>
      tx.doctorProfile.create({
        data: {
          licenseNumber: crypto.randomUUID(),
          verificationStatus: 'verified',
          specialty: { connect: { id: specialty.id } },
          city: { connect: { id: city.id } },
          user: { create: account('doctor', lastName) },
          // Mondays and Tuesdays, 9:00 to 10:00.
          availabilities: {
            create: [1, 2].map((weekday) => ({
              weekday,
              startMinute: 540,
              endMinute: 600,
            })),
          },
        },
      });
    const newPatient = (lastName: string) =>
      tx.patientProfile.create({
        data: { user: { create: account('patient', lastName) } },
      });
    // 2030-01-07 is a Monday; 9:00 in Tunis is 8:00 UTC.
    const book = (
      doctorId: string,
      patientId: string,
      status: AppointmentStatus,
      day = 7,
      hour = 8,
    ) => {
      const startsAt = new Date(Date.UTC(2030, 0, day, hour));
      return tx.appointment.create({
        data: {
          doctorId,
          patientId,
          startsAt,
          endsAt: new Date(startsAt.getTime() + 30 * 60_000),
          status,
        },
      });
    };
    const as = (id: string, role: Role) =>
      startApi(tx, { id, roles: [role] } satisfies AuthUser);
    return { newDoctor, newPatient, book, as };
  }

  it('shows the doctor’s own week, from Monday', () =>
    rolledBack(async (tx) => {
      const { newDoctor, newPatient, book, as } = await setup(tx);
      const amira = await newDoctor('Amira');
      const karim = await newDoctor('Karim');
      const sami = await newPatient('Sami');
      await book(amira.id, sami.id, 'confirmed');
      await book(amira.id, sami.id, 'cancelled', 8);
      await book(karim.id, sami.id, 'confirmed', 9);

      const { body } = await (
        await as(amira.userId, 'doctor')
      )
        .get('/doctors/me/calendar?week=2030-01-10')
        .expect(200);
      expect(body.weekStart).toBe('2030-01-07');
      expect(body.previousWeek).toBe('2029-12-31');
      expect(body.days).toHaveLength(7);
      expect(body.days[0]).toMatchObject({
        date: '2030-01-07',
        hours: [{ start: '09:00', end: '10:00' }],
        dayOff: null,
      });
      expect(body.days[0].appointments).toEqual([
        expect.objectContaining({
          status: 'confirmed',
          patient: { firstName: 'Test', lastName: 'Sami' },
          hasNote: false,
          canWriteNote: false,
        }),
      ]);
      // The cancelled one and Karim's patient don't show.
      expect(
        body.days.flatMap((d: { appointments: [] }) => d.appointments),
      ).toHaveLength(1);
      expect(body.days[0].appointments[0]).not.toHaveProperty('patientId');
    }));

  it('takes days off out of the free times, and refuses overlaps', () =>
    rolledBack(async (tx) => {
      const { newDoctor, newPatient, book, as } = await setup(tx);
      const amira = await newDoctor('Amira');
      const sami = await newPatient('Sami');
      await book(amira.id, sami.id, 'confirmed');
      const api = await as(amira.userId, 'doctor');
      const slots = new AvailabilityService(tx as unknown as PrismaService);
      const before = await slots.getFreeSlots(amira.id, {
        from: '2030-01-07',
        days: 7,
      });
      expect(before).toHaveLength(3);

      const { body } = await api
        .post('/doctors/me/time-off')
        .send({
          startsOn: '2030-01-07',
          endsOn: '2030-01-07',
          reason: 'Congrès',
        })
        .expect(201);
      expect(body).toMatchObject({ reason: 'Congrès', appointmentsDuring: 1 });
      const after = await slots.getFreeSlots(amira.id, {
        from: '2030-01-07',
        days: 7,
      });
      expect(after).toHaveLength(2);
      expect(
        after.every((s) => s.startsAt.toISOString().startsWith('2030-01-08')),
      ).toBe(true);

      await api
        .post('/doctors/me/time-off')
        .send({ startsOn: '2030-01-06', endsOn: '2030-01-08' })
        .expect(409);
      await api
        .post('/doctors/me/time-off')
        .send({ startsOn: '2020-01-06', endsOn: '2020-01-08' })
        .expect(400);

      const week = await api
        .get('/doctors/me/calendar?week=2030-01-07')
        .expect(200);
      expect(week.body.days[0].dayOff).toEqual({
        id: body.id,
        reason: 'Congrès',
      });

      // Another doctor can't remove it.
      const karim = await newDoctor('Karim');
      await (
        await as(karim.userId, 'doctor')
      )
        .delete(`/doctors/me/time-off/${body.id}`)
        .expect(404);
      await api.delete(`/doctors/me/time-off/${body.id}`).expect(204);
      expect(
        await slots.getFreeSlots(amira.id, { from: '2030-01-07', days: 7 }),
      ).toHaveLength(3);
    }));

  it('keeps notes private to the doctor, with follow-ups', () =>
    rolledBack(async (tx) => {
      const { newDoctor, newPatient, book, as } = await setup(tx);
      const amira = await newDoctor('Amira');
      const karim = await newDoctor('Karim');
      const sami = await newPatient('Sami');
      const done = await book(amira.id, sami.id, 'completed');
      const later = await book(amira.id, sami.id, 'confirmed', 14);
      const api = await as(amira.userId, 'doctor');

      // Not before the patient arrives.
      await api
        .put(`/doctors/me/notes/${later.id}`)
        .send({ text: 'Trop tôt' })
        .expect(409);
      // Not before the consultation.
      await api
        .put(`/doctors/me/notes/${done.id}`)
        .send({ text: 'Revoir', followUpOn: '2030-01-01' })
        .expect(400);
      const saved = await api
        .put(`/doctors/me/notes/${done.id}`)
        .send({ text: 'Revoir la tension.', followUpOn: '2030-02-01' })
        .expect(200);
      expect(saved.body.note).toMatchObject({
        text: 'Revoir la tension.',
        followUpOn: '2030-02-01T00:00:00.000Z',
        followUpDoneAt: null,
      });

      // Another doctor, or a patient, can't read it.
      await (
        await as(karim.userId, 'doctor')
      )
        .get(`/doctors/me/notes/${done.id}`)
        .expect(404);
      await (
        await as(sami.userId, 'patient')
      )
        .get(`/doctors/me/notes/${done.id}`)
        .expect(403);

      const followUps = await api.get('/doctors/me/follow-ups').expect(200);
      expect(followUps.body).toEqual([
        expect.objectContaining({
          appointmentId: done.id,
          patient: { firstName: 'Test', lastName: 'Sami' },
        }),
      ]);
      // Done: it leaves the list; the text and the date stay.
      const marked = await api
        .put(`/doctors/me/notes/${done.id}`)
        .send({ text: 'Revoir la tension.', followUpDone: true })
        .expect(200);
      expect(marked.body.note.followUpOn).toBe('2030-02-01T00:00:00.000Z');
      expect(marked.body.note.followUpDoneAt).not.toBeNull();
      expect(
        (await api.get('/doctors/me/follow-ups').expect(200)).body,
      ).toEqual([]);

      const week = await api
        .get('/doctors/me/calendar?week=2030-01-07')
        .expect(200);
      expect(week.body.days[0].appointments[0]).toMatchObject({
        hasNote: true,
        canWriteNote: true,
      });
    }));

  it('lists the doctor’s patients with the minimum information', () =>
    rolledBack(async (tx) => {
      const { newDoctor, newPatient, book, as } = await setup(tx);
      const amira = await newDoctor('Amira');
      const karim = await newDoctor('Karim');
      const sami = await newPatient('Sami');
      const ines = await newPatient('Ines');
      const walid = await newPatient('Walid');
      await book(amira.id, sami.id, 'completed', 7);
      await book(amira.id, sami.id, 'confirmed', 14);
      await book(amira.id, ines.id, 'pending', 15);
      await book(amira.id, walid.id, 'cancelled', 16);
      await book(karim.id, walid.id, 'completed', 8);

      const { body } = await (
        await as(amira.userId, 'doctor')
      )
        .get('/doctors/me/patient-list')
        .expect(200);
      expect(body).toEqual([
        {
          id: ines.id,
          firstName: 'Test',
          lastName: 'Ines',
          consultations: 0,
          lastConsultation: null,
          nextAppointment: '2030-01-15T08:00:00.000Z',
        },
        {
          id: sami.id,
          firstName: 'Test',
          lastName: 'Sami',
          consultations: 1,
          lastConsultation: '2030-01-07T08:00:00.000Z',
          nextAppointment: '2030-01-14T08:00:00.000Z',
        },
      ]);
    }));
});
