import { EventEmitter2 } from '@nestjs/event-emitter';
import { AppointmentsService } from '../src/appointments/appointments.service.js';
import type { AvailabilityService } from '../src/availability/availability.service.js';
import type { AuthUser } from '../src/common/current-user.js';
import type {
  AppointmentStatus,
  Prisma,
} from '../src/generated/prisma/client.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anyId = '01a27b13-0000-7000-8000-000000000000';

describe('appointment access', () => {
  it('needs a login', async () => {
    const api = await startApi({});
    await api.get(`/appointments/${anyId}`).expect(401);
    await api.patch(`/appointments/${anyId}/status`).expect(401);
  });

  it('is refused to an admin', async () => {
    const api = await startApi({}, { id: anyId, roles: ['admin'] });
    await api.get(`/appointments/${anyId}`).expect(403);
  });

  it('keeps the dashboard for doctors', async () => {
    const path = '/doctors/me/dashboard';
    await (await startApi({})).get(path).expect(401);
    const patient = await startApi({}, { id: anyId, roles: ['patient'] });
    await patient.get(path).expect(403);
    const doctor = await startApi({}, { id: anyId, roles: ['doctor'] });
    await doctor.get(`${path}?date=tomorrow`).expect(400);
  });

  it.each(['pending', 'rescheduled', 'done'])(
    'rejects the status %s',
    async (status) => {
      const api = await startApi({}, { id: anyId, roles: ['doctor'] });
      await api
        .patch(`/appointments/${anyId}/status`)
        .send({ status })
        .expect(400);
    },
  );
});

describe.skipIf(!process.env.DATABASE_URL)('appointment lifecycle', () => {
  const rolledBack = useRolledBack();

  async function setup(tx: Prisma.TransactionClient) {
    const name = crypto.randomUUID();
    const newUser = () => ({
      create: {
        email: `${crypto.randomUUID()}@test.invalid`,
        passwordHash: 'x',
        firstName: 'Test',
        lastName: 'Test',
      },
    });
    const newPatient = () =>
      tx.patientProfile.create({ data: { user: newUser() } });
    const patient = await newPatient();
    const stranger = await newPatient();
    const doctor = await tx.doctorProfile.create({
      data: {
        licenseNumber: name,
        user: newUser(),
        city: { create: { name, governorate: name } },
        specialty: { create: { name } },
      },
    });
    const book = (
      status: AppointmentStatus,
      startsAt = new Date('2030-01-07T08:00:00Z'),
      patientId = patient.id,
    ) =>
      tx.appointment.create({
        data: {
          doctorId: doctor.id,
          patientId,
          startsAt,
          endsAt: new Date(startsAt.getTime() + 30 * 60_000),
          status,
        },
      });
    const doctorUser: AuthUser = { id: doctor.userId, roles: ['doctor'] };
    const patientUser: AuthUser = { id: patient.userId, roles: ['patient'] };
    const strangerUser: AuthUser = { id: stranger.userId, roles: ['patient'] };
    const change = async (
      user: AuthUser,
      id: string,
      status: string,
      expected: number,
    ) => {
      const api = await startApi(tx, user);
      const response = await api
        .patch(`/appointments/${id}/status`)
        .send({ status });
      expect(response.status, JSON.stringify(response.body)).toBe(expected);
      return response.body;
    };
    const strangerId = stranger.id;
    return { book, change, doctorUser, patientUser, strangerUser, strangerId };
  }

  it('goes from request to completed, and tells the patient it is confirmed', () =>
    rolledBack(async (tx) => {
      const { book, change, doctorUser, patientUser } = await setup(tx);
      const { id } = await book('pending');
      const confirmed = await change(doctorUser, id, 'confirmed', 200);
      expect(confirmed).toMatchObject({
        status: 'confirmed',
        nextStatuses: ['cancelled'],
      });

      // Move it to now: check-in is only possible on the day itself.
      await tx.appointment.update({
        where: { id },
        data: { startsAt: new Date(), endsAt: new Date(Date.now() + 60_000) },
      });
      await change(doctorUser, id, 'checked_in', 200);
      await change(doctorUser, id, 'in_progress', 200);
      const done = await change(doctorUser, id, 'completed', 200);
      expect(done.nextStatuses).toEqual([]);

      const notifications = await tx.notification.findMany({
        where: { appointmentId: id },
        orderBy: { createdAt: 'asc' },
      });
      // Confirmed, then the waiting room: next in line, then their turn.
      expect(notifications).toMatchObject([
        { userId: patientUser.id, type: 'appointment_confirmed' },
        { userId: patientUser.id, type: 'queue_next' },
        { userId: patientUser.id, type: 'queue_turn' },
      ]);
    }));

  it('lets the patient cancel, and tells the doctor', () =>
    rolledBack(async (tx) => {
      const { book, change, doctorUser, patientUser } = await setup(tx);
      const { id } = await book('confirmed');
      await change(patientUser, id, 'cancelled', 200);
      await change(doctorUser, id, 'confirmed', 409);
      const notifications = await tx.notification.findMany({
        where: { appointmentId: id },
      });
      expect(notifications).toMatchObject([
        { userId: doctorUser.id, type: 'appointment_cancelled' },
      ]);
    }));

  it("doesn't let a patient confirm", () =>
    rolledBack(async (tx) => {
      const { book, change, patientUser } = await setup(tx);
      await change(patientUser, (await book('pending')).id, 'confirmed', 403);
    }));

  it("hides an appointment from anyone who isn't part of it", () =>
    rolledBack(async (tx) => {
      const { book, change, strangerUser } = await setup(tx);
      const { id } = await book('pending');
      await (
        await startApi(tx, strangerUser)
      )
        .get(`/appointments/${id}`)
        .expect(404);
      await change(strangerUser, id, 'cancelled', 404);
    }));

  it('closes the other requests for a slot once one is confirmed', () =>
    rolledBack(async (tx) => {
      const {
        book,
        change,
        doctorUser,
        patientUser,
        strangerUser,
        strangerId,
      } = await setup(tx);
      const at = (time: string) => new Date(`2030-01-07T${time}:00Z`);
      const first = await book('pending', at('08:00'));
      const same = await book('pending', at('08:00'), strangerId);
      const partly = await book('pending', at('08:15'), strangerId);
      // These two only touch the confirmed time, so they stay open.
      const before = await book('pending', at('07:30'), strangerId);
      const after = await book('pending', at('08:30'), strangerId);
      await change(doctorUser, first.id, 'confirmed', 200);

      const rows = await tx.appointment.findMany({
        where: { doctor: { userId: doctorUser.id } },
      });
      const status = Object.fromEntries(rows.map((r) => [r.id, r.status]));
      expect(status).toEqual({
        [first.id]: 'confirmed',
        [same.id]: 'cancelled',
        [partly.id]: 'cancelled',
        [before.id]: 'pending',
        [after.id]: 'pending',
      });

      const notifications = await tx.notification.findMany({
        where: { appointmentId: { in: rows.map((r) => r.id) } },
      });
      const told = (id: string) =>
        notifications.filter((n) => n.appointmentId === id);
      expect(notifications).toHaveLength(3);
      expect(told(first.id)).toMatchObject([
        { userId: patientUser.id, type: 'appointment_confirmed' },
      ]);
      for (const { id } of [same, partly]) {
        expect(told(id)).toMatchObject([
          {
            userId: strangerUser.id,
            type: 'appointment_cancelled',
            content: expect.stringContaining('attribué à un autre patient'),
          },
        ]);
      }
      await change(doctorUser, same.id, 'confirmed', 409);
    }));

  it('keeps every request open when the confirmation is refused', () =>
    rolledBack(async (tx) => {
      const { book, change, doctorUser, strangerId } = await setup(tx);
      await book('confirmed');
      const request = await book('pending');
      const other = await book('pending', undefined, strangerId);
      const { message } = await change(
        doctorUser,
        request.id,
        'confirmed',
        409,
      );
      expect(message).toMatch(/déjà confirmé/);
      expect(
        await tx.appointment.count({
          where: { id: { in: [request.id, other.id] }, status: 'pending' },
        }),
      ).toBe(2);
    }));

  it('refuses a change when someone else changed it at the same moment', () =>
    rolledBack(async (tx) => {
      const { book, doctorUser } = await setup(tx);
      const { id } = await book('pending');
      // The patient cancels between the moment we read it and the moment we write.
      const appointment = {
        findUnique: async (args: Prisma.AppointmentFindUniqueArgs) => {
          const row = await tx.appointment.findUnique(args);
          await tx.appointment.update({
            where: { id },
            data: { status: 'cancelled' },
          });
          return row;
        },
        update: (args: Prisma.AppointmentUpdateArgs) =>
          tx.appointment.update(args),
      };
      const db = {
        appointment,
        $queryRaw: () => Promise.resolve([]),
        $transaction: (run: (inner: unknown) => unknown) => run(db),
      };
      const service = new AppointmentsService(
        db as unknown as PrismaService,
        new EventEmitter2(),
        {} as AvailabilityService,
      );
      await expect(
        service.changeStatus(doctorUser, id, { status: 'confirmed' }),
      ).rejects.toThrow('vient de changer');
    }));

  it("shows a doctor one day and all open requests, but nobody else's", () =>
    rolledBack(async (tx) => {
      const { book, doctorUser, strangerUser } = await setup(tx);
      // 2030-01-07 in Tunis runs from 23:00 UTC the day before to 23:00 UTC.
      const first = await book('confirmed', new Date('2030-01-06T23:00:00Z'));
      const last = await book('completed', new Date('2030-01-07T22:30:00Z'));
      await book('confirmed', new Date('2030-01-06T22:30:00Z'));
      await book('confirmed', new Date('2030-01-07T23:00:00Z'));
      await book('cancelled');
      const request = await book('pending', new Date('2030-02-01T08:00:00Z'));

      const ids = (rows: { id: string }[]) => rows.map((row) => row.id);
      const path = '/doctors/me/dashboard?date=2030-01-07';
      const api = await startApi(tx, doctorUser);
      const { body } = await api.get(path).expect(200);
      expect(body.date).toBe('2030-01-07');
      expect(ids(body.appointments)).toEqual([first.id, last.id]);
      expect(ids(body.requests)).toEqual([request.id]);
      expect(body.requests[0].nextStatuses).toEqual(['confirmed', 'cancelled']);

      const other = await startApi(tx, { ...strangerUser, roles: ['doctor'] });
      await other.get(path).expect(200, {
        date: '2030-01-07',
        appointments: [],
        requests: [],
        waiting: [],
      });
    }));
});
