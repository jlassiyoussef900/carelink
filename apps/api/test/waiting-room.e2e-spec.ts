import { startOfTunisDay, tunisDate } from '../src/availability/tunis-time.js';
import type { AuthUser } from '../src/common/current-user.js';
import type {
  AppointmentStatus,
  Prisma,
  Role,
} from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const MINUTE = 60_000;
const anId = crypto.randomUUID();

describe('waiting room requests', () => {
  it('is for patients only', async () => {
    await (await startApi({})).get('/patients/me/waiting-room').expect(401);
    for (const role of ['doctor', 'secretary', 'pharmacist'] as Role[]) {
      await (
        await startApi({}, { id: anId, roles: [role] })
      )
        .get('/patients/me/waiting-room')
        .expect(403);
    }
  });
});

describe.skipIf(!process.env.DATABASE_URL)('waiting room', () => {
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
          specialty: { connect: { id: specialty.id } },
          city: { connect: { id: city.id } },
          user: { create: account('doctor', lastName) },
        },
      });
    const newPatient = (lastName: string) =>
      tx.patientProfile.create({
        data: { user: { create: account('patient', lastName) } },
      });
    const doctor = await newDoctor('Attente');
    const other = await newDoctor('Autre');
    // Today in Tunis, from 00:10, one slot of 30 minutes after another.
    const day = startOfTunisDay(tunisDate(new Date()));
    let slot = 0;
    const book = async (
      patientId: string,
      status: AppointmentStatus,
      extra: Partial<Prisma.AppointmentUncheckedCreateInput> = {},
    ) => {
      const startsAt = new Date(day.getTime() + (10 + 30 * slot++) * MINUTE);
      return tx.appointment.create({
        data: {
          doctorId: doctor.id,
          patientId,
          startsAt,
          endsAt: new Date(startsAt.getTime() + 30 * MINUTE),
          status,
          ...extra,
        },
      });
    };
    const as = (userId: string, role: Role) =>
      startApi(tx, { id: userId, roles: [role] } satisfies AuthUser);
    const waitingRoom = async (userId: string) =>
      (
        await (
          await as(userId, 'patient')
        )
          .get('/patients/me/waiting-room')
          .expect(200)
      ).body;
    return { doctor, other, newPatient, book, as, waitingRoom };
  }
  const ago = (minutes: number) => new Date(Date.now() - minutes * MINUTE);

  it('gives the place, the people ahead and an estimate', () =>
    rolledBack(async (tx) => {
      const { doctor, newPatient, book, waitingRoom } = await setup(tx);
      const [a, b, c, d] = await Promise.all(
        ['Amel', 'Badr', 'Chiraz', 'Dali'].map((n) => newPatient(n)),
      );
      // Arrived in this order: Badr, Amel, Chiraz. Dali has not arrived.
      await book(a.id, 'checked_in', { checkedInAt: ago(20) });
      await book(b.id, 'checked_in', { checkedInAt: ago(30) });
      await book(c.id, 'checked_in', { checkedInAt: ago(5) });
      await book(d.id, 'confirmed');

      const amel = await waitingRoom(a.userId);
      expect(amel.items).toHaveLength(1);
      expect(amel.items[0]).toMatchObject({
        doctor: { id: doctor.id, lastName: 'Attente' },
        yourTurn: false,
        position: 2,
        ahead: 1,
        waitingTotal: 3,
        consultationRunning: false,
        // Nothing done today yet: the booked length, 30 minutes.
        estimate: { minutes: 30, perConsultation: 30, basis: 'appointments' },
      });
      // Other patients are counted, never named.
      expect(JSON.stringify(amel)).not.toMatch(/Badr|Chiraz|Dali/);
      expect((await waitingRoom(b.userId)).items[0]).toMatchObject({
        position: 1,
        ahead: 0,
        estimate: { minutes: 0 },
      });
      expect((await waitingRoom(d.userId)).items).toEqual([]);
    }));

  it('counts the running consultation and today’s real lengths', () =>
    rolledBack(async (tx) => {
      const { newPatient, book, waitingRoom } = await setup(tx);
      const [a, b, x, y] = await Promise.all(
        ['Amel', 'Badr', 'X', 'Y'].map((n) => newPatient(n)),
      );
      await book(b.id, 'in_progress', {
        checkedInAt: ago(40),
        startedAt: ago(10),
      });
      await book(a.id, 'checked_in', { checkedInAt: ago(20) });

      // Booked 30 minutes, running for 10: 20 left. First in line: 20.
      expect((await waitingRoom(a.userId)).items[0]).toMatchObject({
        position: 1,
        consultationRunning: true,
        estimate: { minutes: 20, basis: 'appointments' },
      });
      expect((await waitingRoom(b.userId)).items[0]).toMatchObject({
        yourTurn: true,
      });

      // Two consultations done today, 12 and 18 minutes: 15 on average.
      await book(x.id, 'completed', {
        startedAt: ago(100),
        completedAt: ago(88),
      });
      await book(y.id, 'completed', {
        startedAt: ago(80),
        completedAt: ago(62),
      });
      // 15 - 10 = 5 left, rounded to 5.
      expect((await waitingRoom(a.userId)).items[0].estimate).toEqual({
        minutes: 5,
        perConsultation: 15,
        basis: 'today',
      });
    }));

  it('keeps each doctor’s waiting room apart, and today only', () =>
    rolledBack(async (tx) => {
      const { other, newPatient, book, waitingRoom } = await setup(tx);
      const a = await newPatient('Amel');
      const b = await newPatient('Badr');
      await book(b.id, 'checked_in', {
        checkedInAt: ago(30),
        doctorId: other.id,
      });
      await book(a.id, 'checked_in', { checkedInAt: ago(20) });
      expect((await waitingRoom(a.userId)).items[0]).toMatchObject({
        position: 1,
        waitingTotal: 1,
      });
      // Yesterday's waiting patient doesn't count.
      const yesterday = new Date(Date.now() - 24 * 60 * MINUTE);
      await tx.appointment.create({
        data: {
          doctorId: other.id,
          patientId: a.id,
          startsAt: yesterday,
          endsAt: new Date(yesterday.getTime() + 30 * MINUTE),
          status: 'checked_in',
          checkedInAt: yesterday,
        },
      });
      expect((await waitingRoom(a.userId)).items).toHaveLength(1);
    }));

  it('ignores a consultation left open on an earlier day', () =>
    rolledBack(async (tx) => {
      const { newPatient, book, waitingRoom } = await setup(tx);
      const a = await newPatient('Amel');
      const b = await newPatient('Badr');
      const yesterday = new Date(Date.now() - 24 * 60 * MINUTE);
      await book(b.id, 'in_progress', {
        startsAt: yesterday,
        endsAt: new Date(yesterday.getTime() + 30 * MINUTE),
        checkedInAt: yesterday,
        startedAt: yesterday,
      });
      await book(a.id, 'checked_in', { checkedInAt: ago(20) });
      expect((await waitingRoom(a.userId)).items[0]).toMatchObject({
        position: 1,
        consultationRunning: false,
        estimate: { minutes: 0 },
      });
    }));

  it('tells the patient who is next and whose turn it is', () =>
    rolledBack(async (tx) => {
      const { doctor, newPatient, book, as } = await setup(tx);
      const [a, b] = await Promise.all(
        ['Amel', 'Badr'].map((n) => newPatient(n)),
      );
      const first = await book(a.id, 'confirmed');
      const second = await book(b.id, 'confirmed');
      const api = await as(doctor.userId, 'doctor');
      const status = (id: string, to: AppointmentStatus) =>
        api
          .patch(`/appointments/${id}/status`)
          .send({ status: to })
          .expect(200);
      const notices = async (userId: string) =>
        (
          await tx.notification.findMany({
            where: { userId, type: { in: ['queue_next', 'queue_turn'] } },
            orderBy: { createdAt: 'asc' },
          })
        ).map((n) => [n.type, n.appointmentId]);

      await status(first.id, 'checked_in');
      await status(second.id, 'checked_in');
      // Amel arrived first, with nobody ahead: she is next. Badr is not, yet.
      expect(await notices(a.userId)).toEqual([['queue_next', first.id]]);
      expect(await notices(b.userId)).toEqual([]);

      await status(first.id, 'in_progress');
      expect(await notices(a.userId)).toEqual([
        ['queue_next', first.id],
        ['queue_turn', first.id],
      ]);
      expect(await notices(b.userId)).toEqual([['queue_next', second.id]]);
      const turn = await tx.notification.findFirstOrThrow({
        where: { userId: a.userId, type: 'queue_turn' },
      });
      expect(turn.content).toBe(
        'C’est votre tour : le Dr Attente vous attend.',
      );
      const next = await tx.notification.findFirstOrThrow({
        where: { userId: b.userId, type: 'queue_next' },
      });
      expect(next.content).toBe(
        'Vous êtes le prochain patient du Dr Attente. Restez près de la salle d’attente.',
      );

      await status(first.id, 'completed');
      // Still next: no second notice.
      expect(await notices(b.userId)).toHaveLength(1);
      await status(second.id, 'in_progress');
      expect(await notices(b.userId)).toEqual([
        ['queue_next', second.id],
        ['queue_turn', second.id],
      ]);

      const times = await tx.appointment.findUniqueOrThrow({
        where: { id: first.id },
      });
      expect(times.startedAt).toBeInstanceOf(Date);
      expect(times.completedAt!.getTime()).toBeGreaterThanOrEqual(
        times.startedAt!.getTime(),
      );
    }));

  it('refuses a consultation that ends before it starts', () =>
    rolledBack(async (tx) => {
      const { newPatient, book } = await setup(tx);
      const a = await newPatient('Amel');
      // Last in the test: the failed insert ends the test's transaction.
      await expect(
        book(a.id, 'completed', { startedAt: ago(5), completedAt: ago(10) }),
      ).rejects.toThrow(/appointments_consultation_times_check/);
    }));
});
