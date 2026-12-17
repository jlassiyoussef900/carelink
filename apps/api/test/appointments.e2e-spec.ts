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
    ) =>
      tx.appointment.create({
        data: {
          doctorId: doctor.id,
          patientId: patient.id,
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
    return { book, change, doctorUser, patientUser, strangerUser };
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
      });
      expect(notifications).toMatchObject([
        { userId: patientUser.id, type: 'appointment_confirmed' },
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

  it('answers 409 when the second request for a slot is confirmed', () =>
    rolledBack(async (tx) => {
      const { book, change, doctorUser } = await setup(tx);
      const first = await book('pending');
      const second = await book('pending');
      await change(doctorUser, first.id, 'confirmed', 200);
      const { message } = await change(doctorUser, second.id, 'confirmed', 409);
      expect(message).toMatch(/already confirmed/);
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
      const service = new AppointmentsService(
        { appointment } as unknown as PrismaService,
        new EventEmitter2(),
        {} as AvailabilityService,
      );
      await expect(
        service.changeStatus(doctorUser, id, { status: 'confirmed' }),
      ).rejects.toThrow('just changed');
    }));
});
