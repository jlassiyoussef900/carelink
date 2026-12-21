import type { AuthUser } from '../src/common/current-user.js';
import type {
  AppointmentStatus,
  Prisma,
  Role,
} from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anyId = '01a27b13-0000-7000-8000-000000000000';

describe('secretary access', () => {
  it.each(['/secretary/doctors', `/secretary/doctors/${anyId}/dashboard`])(
    'keeps %s for secretaries',
    async (path) => {
      await (await startApi({})).get(path).expect(401);
      const doctor = await startApi({}, { id: anyId, roles: ['doctor'] });
      await doctor.get(path).expect(403);
    },
  );

  it('keeps the list of secretaries for the doctor', async () => {
    const path = '/doctors/me/secretaries';
    await (await startApi({})).get(path).expect(401);
    const api = await startApi({}, { id: anyId, roles: ['secretary'] });
    await api.get(path).expect(403);
    await api.post(path).send({ email: 'a@test.invalid' }).expect(403);
    await api.delete(`${path}/${anyId}`).expect(403);
  });

  it('checks what is sent', async () => {
    const doctor = await startApi({}, { id: anyId, roles: ['doctor'] });
    const path = '/doctors/me/secretaries';
    await doctor.post(path).send({ email: 'not-an-email' }).expect(400);
    await doctor.delete(`${path}/1`).expect(400);
    await doctor.post('/notifications/read').send({ ids: [] }).expect(400);
  });

  it('needs a login for notifications', async () => {
    const api = await startApi({});
    await api.get('/notifications').expect(401);
    await api.post('/notifications/read').expect(401);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('secretaries', () => {
  const rolledBack = useRolledBack();

  async function setup(tx: Prisma.TransactionClient) {
    const name = crypto.randomUUID();
    const account = (role: Role, lastName = 'Test') => ({
      email: `${crypto.randomUUID()}@test.invalid`,
      passwordHash: 'x',
      firstName: 'Test',
      lastName,
      roles: { create: { role } },
    });
    const specialty = await tx.specialty.create({ data: { name } });
    const city = await tx.city.create({ data: { name, governorate: name } });
    const newDoctor = () =>
      tx.doctorProfile.create({
        data: {
          licenseNumber: crypto.randomUUID(),
          specialty: { connect: { id: specialty.id } },
          city: { connect: { id: city.id } },
          user: { create: account('doctor') },
        },
      });
    const newPatient = (lastName: string) =>
      tx.patientProfile.create({
        data: { user: { create: account('patient', lastName) } },
      });
    const [doctor, otherDoctor] = [await newDoctor(), await newDoctor()];
    const patient = await newPatient('First');
    const secretary = await tx.user.create({ data: account('secretary') });

    const as = (id: string, role: Role) => {
      const user: AuthUser = { id, roles: [role] };
      return startApi(tx, user);
    };
    const book = (
      status: AppointmentStatus,
      startsAt = new Date('2030-01-07T08:00:00Z'),
      patientId = patient.id,
      doctorId = doctor.id,
    ) =>
      tx.appointment.create({
        data: {
          doctorId,
          patientId,
          startsAt,
          endsAt: new Date(startsAt.getTime() + 60_000),
          status,
        },
      });
    const link = () =>
      tx.doctorSecretary.create({
        data: { doctorId: doctor.id, secretaryId: secretary.id },
      });
    return {
      doctor,
      otherDoctor,
      patient,
      newPatient,
      secretary,
      as,
      book,
      link,
    };
  }

  it('lets a doctor add and remove a secretary by email', () =>
    rolledBack(async (tx) => {
      const { doctor, otherDoctor, secretary, as } = await setup(tx);
      const path = '/doctors/me/secretaries';
      const api = await as(doctor.userId, 'doctor');
      const email = ` ${secretary.email!.toUpperCase()} `;
      const { body } = await api.post(path).send({ email }).expect(201);
      expect(body).toEqual({
        id: secretary.id,
        email: secretary.email,
        firstName: 'Test',
        lastName: 'Test',
      });
      // Twice is fine.
      await api.post(path).send({ email }).expect(201);
      await api.get(path).expect(200, [body]);

      const desk = await as(secretary.id, 'secretary');
      const doctors = await desk.get('/secretary/doctors').expect(200);
      expect(doctors.body).toMatchObject([{ id: doctor.id }]);

      // Another doctor can't remove the link.
      const other = await as(otherDoctor.userId, 'doctor');
      await other.delete(`${path}/${secretary.id}`).expect(204);
      await api.get(path).expect(200, [body]);

      await api.delete(`${path}/${secretary.id}`).expect(204);
      await api.get(path).expect(200, []);
      await desk.get(`/secretary/doctors/${doctor.id}/dashboard`).expect(404);
    }));

  it("doesn't tell whether an email belongs to a patient", () =>
    rolledBack(async (tx) => {
      const { doctor, patient, as } = await setup(tx);
      const { email } = await tx.user.findUniqueOrThrow({
        where: { id: patient.userId },
      });
      const api = await as(doctor.userId, 'doctor');
      const answers = [];
      for (const tried of [email, 'nobody@test.invalid']) {
        const { body } = await api
          .post('/doctors/me/secretaries')
          .send({ email: tried })
          .expect(404);
        answers.push(body);
      }
      expect(answers[0]).toEqual(answers[1]);
    }));

  it('hides the appointments of other doctors', () =>
    rolledBack(async (tx) => {
      const { otherDoctor, patient, secretary, as, book, link } =
        await setup(tx);
      await link();
      const { id } = await book(
        'pending',
        undefined,
        patient.id,
        otherDoctor.id,
      );
      const desk = await as(secretary.id, 'secretary');
      await desk
        .get(`/secretary/doctors/${otherDoctor.id}/dashboard`)
        .expect(404);
      await desk.get(`/appointments/${id}`).expect(404);
      await desk
        .patch(`/appointments/${id}/status`)
        .send({ status: 'confirmed' })
        .expect(404);
    }));

  it('lets a secretary confirm, but not start a consultation', () =>
    rolledBack(async (tx) => {
      const { patient, secretary, as, book, link } = await setup(tx);
      await link();
      const request = await book('pending');
      const arrived = await book('checked_in', new Date());
      const desk = await as(secretary.id, 'secretary');
      await desk
        .patch(`/appointments/${request.id}/status`)
        .send({ status: 'confirmed' })
        .expect(200);
      await desk
        .patch(`/appointments/${arrived.id}/status`)
        .send({ status: 'in_progress' })
        .expect(403);
      const told = await tx.notification.findMany({
        where: { appointmentId: request.id },
      });
      expect(told).toMatchObject([
        { userId: patient.userId, type: 'appointment_confirmed' },
      ]);
    }));

  it('orders the waiting list by arrival, not by appointment time', () =>
    rolledBack(async (tx) => {
      const { doctor, newPatient, secretary, as, book, link } = await setup(tx);
      await link();
      const minute = 60_000;
      // Starts at the first minutes of today in Tunis, whatever the time is now.
      const today = new Date();
      today.setTime(
        Math.floor((today.getTime() + 60 * minute) / (1440 * minute)) *
          (1440 * minute) -
          60 * minute,
      );
      const late = await newPatient('Late');
      const first = await book('confirmed', today);
      const second = await book(
        'confirmed',
        new Date(today.getTime() + minute),
        late.id,
      );
      const desk = await as(secretary.id, 'secretary');
      for (const { id } of [second, first]) {
        const { body } = await desk
          .patch(`/appointments/${id}/status`)
          .send({ status: 'checked_in' })
          .expect(200);
        expect(body.checkedInAt).not.toBeNull();
      }
      const path = `/secretary/doctors/${doctor.id}/dashboard`;
      const { body } = await desk.get(path).expect(200);
      const ids = (rows: { id: string }[]) => rows.map((row) => row.id);
      expect(ids(body.waiting)).toEqual([second.id, first.id]);
      expect(ids(body.appointments)).toEqual([first.id, second.id]);
      // Still the people waiting now when another day is shown.
      const other = await desk.get(`${path}?date=2030-01-07`).expect(200);
      expect(ids(other.body.waiting)).toEqual([second.id, first.id]);
    }));

  it("doesn't let a secretary confirm their own request as a patient", () =>
    rolledBack(async (tx) => {
      const { doctor, patient, secretary, book, link } = await setup(tx);
      await link();
      const own = await tx.patientProfile.create({
        data: { userId: secretary.id },
      });
      const mine = await book('pending', undefined, own.id);
      const other = await book(
        'pending',
        new Date('2030-01-07T09:00:00Z'),
        patient.id,
      );
      const desk = await startApi(tx, {
        id: secretary.id,
        roles: ['patient', 'secretary'],
      });

      const { body } = await desk
        .get(`/secretary/doctors/${doctor.id}/dashboard`)
        .expect(200);
      expect(body.requests).toMatchObject([
        { id: mine.id, nextStatuses: ['cancelled'] },
        { id: other.id, nextStatuses: ['confirmed', 'cancelled'] },
      ]);
      const change = (id: string, status: string) =>
        desk.patch(`/appointments/${id}/status`).send({ status });
      await change(mine.id, 'confirmed').expect(403);
      await change(mine.id, 'cancelled').expect(200);
      await change(other.id, 'confirmed').expect(200);
    }));

  it('gives nothing to someone who is linked but no longer a secretary', () =>
    rolledBack(async (tx) => {
      const { doctor, patient, secretary, as, book, link } = await setup(tx);
      await link();
      const { id } = await book('confirmed');
      await tx.userRole.deleteMany({ where: { userId: secretary.id } });
      await tx.userRole.create({
        data: { userId: secretary.id, role: 'patient' },
      });

      const former = await as(secretary.id, 'patient');
      await former.get('/secretary/doctors').expect(403);
      await former.get(`/appointments/${id}`).expect(404);
      await (
        await as(patient.userId, 'patient')
      )
        .patch(`/appointments/${id}/status`)
        .send({ status: 'cancelled' })
        .expect(200);
      const told = await tx.notification.findMany({
        where: { appointmentId: id },
      });
      expect(told.map((n) => n.userId)).toEqual([doctor.userId]);
    }));

  it('tells the doctor and the secretary when a patient cancels', () =>
    rolledBack(async (tx) => {
      const { doctor, patient, secretary, as, book, link } = await setup(tx);
      await link();
      const { id } = await book('confirmed');
      await (
        await as(patient.userId, 'patient')
      )
        .patch(`/appointments/${id}/status`)
        .send({ status: 'cancelled' })
        .expect(200);

      for (const [userId, role] of [
        [doctor.userId, 'doctor'],
        [secretary.id, 'secretary'],
      ] as const) {
        const api = await as(userId, role);
        const { body } = await api.get('/notifications').expect(200);
        expect(body).toMatchObject({
          unread: 1,
          notifications: [
            { type: 'appointment_cancelled', appointment: { id } },
          ],
        });
      }

      // Nobody can mark someone else's notification as read.
      const desk = await as(secretary.id, 'secretary');
      const all = await tx.notification.findMany({
        where: { appointmentId: id },
      });
      const ids = all.map((notification) => notification.id);
      await desk.post('/notifications/read').send({ ids }).expect(204);
      const unread = await tx.notification.findMany({
        where: { appointmentId: id, readAt: null },
      });
      expect(unread).toMatchObject([{ userId: doctor.userId }]);
    }));
});
