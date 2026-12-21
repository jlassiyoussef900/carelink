import type { AuthUser } from '../src/common/current-user.js';
import type {
  AppointmentStatus,
  Prisma,
  Role,
} from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anId = crypto.randomUUID();

describe('secretary calendar requests', () => {
  it('is for secretaries only', async () => {
    const nobody = await startApi({});
    await nobody.get('/secretary/calendar').expect(401);
    for (const role of ['patient', 'doctor', 'admin'] as const) {
      const api = await startApi({}, { id: anId, roles: [role] });
      await api.get('/secretary/calendar').expect(403);
    }
  });

  it.each(['2030-02-30', 'monday', '2030-01-07&doctor=x'])(
    'refuses the week %s',
    async (week) => {
      const api = await startApi({}, { id: anId, roles: ['secretary'] });
      await api.get(`/secretary/calendar?week=${week}`).expect(400);
    },
  );
});

describe.skipIf(!process.env.DATABASE_URL)('secretary calendar', () => {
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
    const newDoctor = (lastName: string, weekdays: number[]) =>
      tx.doctorProfile.create({
        data: {
          licenseNumber: crypto.randomUUID(),
          verificationStatus: 'verified',
          specialty: { connect: { id: specialty.id } },
          city: { connect: { id: city.id } },
          user: { create: account('doctor', lastName) },
          availabilities: {
            create: weekdays.map((weekday) => ({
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
    const newSecretary = () =>
      tx.user.create({ data: account('secretary', 'Secrétaire') });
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
    const as = (id: string) =>
      startApi(tx, { id, roles: ['secretary'] } satisfies AuthUser);
    return { newDoctor, newPatient, newSecretary, book, as };
  }

  it('shows the week of every doctor the secretary works for, and only them', () =>
    rolledBack(async (tx) => {
      const { newDoctor, newPatient, newSecretary, book, as } = await setup(tx);
      const amira = await newDoctor('Amira', [1, 2]);
      const karim = await newDoctor('Karim', [1, 3]);
      const other = await newDoctor('Autre', [1]);
      const sami = await newPatient('Sami');
      const ines = await newPatient('Ines');
      const secretary = await newSecretary();
      await tx.doctorSecretary.createMany({
        data: [
          { doctorId: amira.id, secretaryId: secretary.id },
          { doctorId: karim.id, secretaryId: secretary.id },
        ],
      });
      const seen = await book(amira.id, sami.id, 'confirmed');
      await book(karim.id, ines.id, 'pending', 7, 8);
      await book(amira.id, ines.id, 'cancelled', 7, 9);
      await book(other.id, ines.id, 'confirmed', 7, 10);
      await tx.consultationNote.create({
        data: {
          appointmentId: seen.id,
          doctorId: amira.id,
          text: 'Privé',
        },
      });
      await tx.doctorTimeOff.create({
        data: {
          doctorId: karim.id,
          startsOn: new Date('2030-01-09'),
          endsOn: new Date('2030-01-09'),
          reason: 'Raison privée',
        },
      });

      const { body } = await (
        await as(secretary.id)
      )
        .get('/secretary/calendar?week=2030-01-10')
        .expect(200);
      expect(body.weekStart).toBe('2030-01-07');
      expect(body.nextWeek).toBe('2030-01-14');
      expect(body.doctors.map((d: { lastName: string }) => d.lastName)).toEqual(
        ['Amira', 'Karim'],
      );
      expect(body.days).toHaveLength(7);
      expect(body.days[0].doctors).toEqual([
        {
          doctorId: amira.id,
          dayOff: false,
          hours: [{ start: '09:00', end: '10:00' }],
        },
        {
          doctorId: karim.id,
          dayOff: false,
          hours: [{ start: '09:00', end: '10:00' }],
        },
      ]);
      // Wednesday: Karim is off, and the reason stays his.
      expect(body.days[2].doctors[1]).toEqual({
        doctorId: karim.id,
        dayOff: true,
        hours: [{ start: '09:00', end: '10:00' }],
      });
      expect(JSON.stringify(body)).not.toContain('Raison privée');
      expect(JSON.stringify(body)).not.toContain('Privé');

      const all = body.days.flatMap(
        (d: { appointments: object[] }) => d.appointments,
      );
      // Not the cancelled one, nor the doctor she doesn't work for.
      expect(all).toHaveLength(2);
      expect(all).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            doctorId: amira.id,
            status: 'confirmed',
            patient: { firstName: 'Test', lastName: 'Sami' },
          }),
          expect.objectContaining({ doctorId: karim.id, status: 'pending' }),
        ]),
      );
      for (const appointment of all) {
        expect(Object.keys(appointment).sort()).toEqual([
          'doctorId',
          'endsAt',
          'id',
          'patient',
          'startsAt',
          'status',
        ]);
      }
    }));

  it('is empty for a secretary no doctor has added', () =>
    rolledBack(async (tx) => {
      const { newSecretary, as } = await setup(tx);
      const secretary = await newSecretary();
      const { body } = await (
        await as(secretary.id)
      )
        .get('/secretary/calendar?week=2030-01-07')
        .expect(200);
      expect(body.doctors).toEqual([]);
      expect(body.days).toHaveLength(7);
      expect(
        body.days.every(
          (d: { doctors: []; appointments: [] }) =>
            d.doctors.length === 0 && d.appointments.length === 0,
        ),
      ).toBe(true);
    }));
});
