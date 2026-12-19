import type { AuthUser } from '../src/common/current-user.js';
import type {
  AppointmentStatus,
  Prisma,
  Role,
} from '../src/generated/prisma/client.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import { AppointmentReminders } from '../src/reminders/appointment-reminders.js';
import { SlotFreedNotifications } from '../src/reminders/slot-freed.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe.skipIf(!process.env.DATABASE_URL)('appointment reminders', () => {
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
    const doctor = await tx.doctorProfile.create({
      data: {
        licenseNumber: crypto.randomUUID(),
        specialty: { connect: { id: specialty.id } },
        city: { connect: { id: city.id } },
        user: { create: account('doctor', 'Rappel') },
      },
    });
    const newPatient = (lastName: string) =>
      tx.patientProfile.create({
        data: { user: { create: account('patient', lastName) } },
      });
    // A fixed hour, far ahead, so no real appointment is in the way.
    const base = new Date(Date.UTC(2031, 2, 3, 8, 0));
    const book = (
      patientId: string,
      startsAt: Date,
      status: AppointmentStatus = 'confirmed',
      extra: Partial<Prisma.AppointmentUncheckedCreateInput> = {},
    ) =>
      tx.appointment.create({
        data: {
          doctorId: doctor.id,
          patientId,
          startsAt,
          endsAt: new Date(startsAt.getTime() + 30 * MINUTE),
          status,
          ...extra,
        },
      });
    const users = new Set<string>();
    const patient = async (lastName: string) => {
      const row = await newPatient(lastName);
      users.add(row.userId);
      return row;
    };
    /** The notices of this test's patients, of one type, oldest first. */
    const notices = async (type: 'appointment_reminder' | 'slot_freed') =>
      tx.notification.findMany({
        where: { userId: { in: [...users] }, type },
        orderBy: { createdAt: 'asc' },
      });
    const as = (id: string, role: Role) =>
      startApi(tx, { id, roles: [role] } satisfies AuthUser);
    return { doctor, base, book, patient, notices, as };
  }

  it('reminds the day before, then on the day, once each', () =>
    rolledBack(async (tx) => {
      const { base, book, patient, notices } = await setup(tx);
      const reminders = new AppointmentReminders(
        tx as unknown as PrismaService,
      );
      const sami = await patient('Sami');
      const { id } = await book(sami.id, base);
      const at = (ms: number) => new Date(base.getTime() - ms);

      await reminders.sendDue(at(DAY + MINUTE));
      expect(await notices('appointment_reminder')).toHaveLength(0);
      await reminders.sendDue(at(20 * HOUR));
      await reminders.sendDue(at(19 * HOUR));
      let sent = await notices('appointment_reminder');
      expect(sent).toHaveLength(1);
      expect(sent[0]).toMatchObject({ appointmentId: id, userId: sami.userId });
      // 08:00 UTC is 09:00 in Tunis.
      expect(sent[0].content).toBe(
        'Rappel : rendez-vous avec le Dr Rappel le lundi 3 mars à 09:00. Si vous ne pouvez pas venir, annulez-le pour libérer la place.',
      );

      await reminders.sendDue(at(90 * MINUTE));
      await reminders.sendDue(at(30 * MINUTE));
      sent = await notices('appointment_reminder');
      expect(sent).toHaveLength(2);
      expect(sent[1].content).toBe(
        'Rappel : votre rendez-vous avec le Dr Rappel est aujourd’hui à 09:00.',
      );
      // After the time: nothing more.
      await reminders.sendDue(at(-MINUTE));
      expect(await notices('appointment_reminder')).toHaveLength(2);
    }));

  it('sends only the reminder of the day when booked late', () =>
    rolledBack(async (tx) => {
      const { base, book, patient, notices } = await setup(tx);
      const reminders = new AppointmentReminders(
        tx as unknown as PrismaService,
      );
      const sami = await patient('Sami');
      const { id } = await book(sami.id, base);
      await reminders.sendDue(new Date(base.getTime() - HOUR));
      await reminders.sendDue(new Date(base.getTime() - 30 * MINUTE));
      const sent = await notices('appointment_reminder');
      expect(sent.map((n) => n.content)).toEqual([
        'Rappel : votre rendez-vous avec le Dr Rappel est aujourd’hui à 09:00.',
      ]);
      const row = await tx.appointment.findUniqueOrThrow({ where: { id } });
      expect(row.remindedDayAt).not.toBeNull();
      expect(row.remindedSoonAt).not.toBeNull();
    }));

  it('reminds only confirmed appointments', () =>
    rolledBack(async (tx) => {
      const { base, book, patient, notices } = await setup(tx);
      const reminders = new AppointmentReminders(
        tx as unknown as PrismaService,
      );
      const sami = await patient('Sami');
      let slot = 0;
      for (const status of [
        'pending',
        'cancelled',
        'checked_in',
        'rescheduled',
      ] as AppointmentStatus[]) {
        await book(sami.id, new Date(base.getTime() + slot++ * HOUR), status);
      }
      await reminders.sendDue(new Date(base.getTime() - HOUR));
      expect(await notices('appointment_reminder')).toHaveLength(0);
    }));

  it('tells the patients booked later when a confirmed time is cancelled', () =>
    rolledBack(async (tx) => {
      const { doctor, book, patient, notices, as } = await setup(tx);
      // Real times, two days ahead: the freed time must still be to come.
      const start = new Date(Math.ceil((Date.now() + 2 * DAY) / HOUR) * HOUR);
      const [p, a, b, c, e] = await Promise.all(
        ['Part', 'Amel', 'Badr', 'Chiraz', 'Emna'].map((n) => patient(n)),
      );
      const freed = await book(p.id, start);
      const amel = await book(a.id, new Date(start.getTime() + HOUR));
      await book(a.id, new Date(start.getTime() + 2 * HOUR));
      const badr = await book(
        b.id,
        new Date(start.getTime() + 3 * HOUR),
        'pending',
      );
      // Earlier than the freed time, or more than 14 days after: not told.
      await book(c.id, new Date(start.getTime() - HOUR));
      await book(e.id, new Date(start.getTime() + 15 * DAY));
      // A pending request of the patient who cancels: nothing to free.
      const request = await book(
        p.id,
        new Date(start.getTime() + 4 * HOUR),
        'pending',
      );

      const api = await as(p.userId, 'patient');
      await api
        .patch(`/appointments/${request.id}/status`)
        .send({ status: 'cancelled' })
        .expect(200);
      expect(await notices('slot_freed')).toHaveLength(0);

      await api
        .patch(`/appointments/${freed.id}/status`)
        .send({ status: 'cancelled' })
        .expect(200);
      const sent = await notices('slot_freed');
      expect(sent.map((n) => [n.userId, n.appointmentId]).sort()).toEqual(
        [
          [a.userId, amel.id],
          [b.userId, badr.id],
        ].sort(),
      );
      expect(sent[0].content).toMatch(
        /^Un créneau s’est libéré chez le Dr Rappel le .+ à \d\d:\d\d\. Pour venir plus tôt, vous pouvez déplacer votre rendez-vous\.$/,
      );
      // The doctor is not told this way.
      expect(
        await tx.notification.count({
          where: { userId: doctor.userId, type: 'slot_freed' },
        }),
      ).toBe(0);
    }));

  it('says nothing about a time too close, or already given again', () =>
    rolledBack(async (tx) => {
      const { book, patient, notices } = await setup(tx);
      const listener = new SlotFreedNotifications(
        tx as unknown as PrismaService,
      );
      const now = new Date();
      const [p, a, q] = await Promise.all(
        ['Part', 'Amel', 'Quentin'].map((n) => patient(n)),
      );
      const soon = await book(
        p.id,
        new Date(now.getTime() + 30 * MINUTE),
        'cancelled',
      );
      await book(a.id, new Date(now.getTime() + 5 * HOUR));
      const event = (appointmentId: string) => ({
        appointmentId,
        status: 'cancelled' as const,
        from: 'confirmed' as const,
        actor: 'patient' as const,
        doctorUserId: '',
        patientUserId: p.userId,
      });
      await listener.notify(event(soon.id), now);
      expect(await notices('slot_freed')).toHaveLength(0);

      const later = await book(
        p.id,
        new Date(now.getTime() + 3 * HOUR),
        'cancelled',
      );
      await book(q.id, new Date(now.getTime() + 3 * HOUR), 'confirmed');
      await listener.notify(event(later.id), now);
      expect(await notices('slot_freed')).toHaveLength(0);
    }));

  it('tells them when a move frees the old time', () =>
    rolledBack(async (tx) => {
      const { book, patient, notices } = await setup(tx);
      const listener = new SlotFreedNotifications(
        tx as unknown as PrismaService,
      );
      const now = new Date();
      const [p, a] = await Promise.all(['Part', 'Amel'].map((n) => patient(n)));
      const old = await book(
        p.id,
        new Date(now.getTime() + 3 * HOUR),
        'rescheduled',
      );
      const moved = await book(
        p.id,
        new Date(now.getTime() + 2 * DAY),
        'confirmed',
        {
          rescheduledFromId: old.id,
        },
      );
      const amel = await book(a.id, new Date(now.getTime() + 6 * HOUR));
      await listener.notify(
        {
          appointmentId: moved.id,
          status: 'confirmed',
          move: 'accepted',
          actor: 'doctor',
          doctorUserId: '',
          patientUserId: p.userId,
        },
        now,
      );
      expect((await notices('slot_freed')).map((n) => n.appointmentId)).toEqual(
        [amel.id],
      );
    }));
});
