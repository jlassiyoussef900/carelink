import { InsightsService } from '../src/admin/insights.service.js';
import type {
  AppointmentStatus,
  Prisma,
  Role,
} from '../src/generated/prisma/client.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const admin = { id: crypto.randomUUID(), roles: ['admin' as const] };

describe('admin insights requests', () => {
  it.each([
    'insights?days=8',
    'insights?days=all',
    'insights?user=1',
    'history?type=other',
    'history?from=2030-02-30',
    'history?from=2030-01-02&to=2030-01-01',
    'history?page=0',
  ])('refuses %s', async (path) => {
    await (await startApi({}, admin)).get(`/admin/${path}`).expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('admin insights', () => {
  const rolledBack = useRolledBack();

  const account = (role: Role, lastName: string) => ({
    email: `${crypto.randomUUID()}@test.invalid`,
    passwordHash: 'x',
    firstName: 'Test',
    lastName,
    roles: { create: { role } },
  });

  /** Two doctors of two new specialties, and a patient. */
  async function setup(tx: Prisma.TransactionClient) {
    const tag = crypto.randomUUID();
    const city = await tx.city.create({
      data: { name: tag, governorate: tag },
    });
    const doctor = (name: string) =>
      tx.doctorProfile.create({
        data: {
          licenseNumber: `${name}-${tag}`,
          specialty: { create: { name: `${name}-${tag}` } },
          city: { connect: { id: city.id } },
          user: { create: account('doctor', `${name}-${tag}`) },
        },
        include: { user: true, specialty: true },
      });
    const patient = await tx.patientProfile.create({
      data: { user: { create: account('patient', `P-${tag}`) } },
      include: { user: true },
    });
    return { tag, patient, a: await doctor('A'), b: await doctor('B') };
  }

  it('counts the appointments of the period, by day in Tunis', () =>
    rolledBack(async (tx) => {
      const { patient, a, b } = await setup(tx);
      const book = (
        doctorId: string,
        startsAt: string,
        status: AppointmentStatus,
      ) =>
        tx.appointment.create({
          data: {
            doctorId,
            patientId: patient.id,
            status,
            startsAt: new Date(startsAt),
            endsAt: new Date(Date.parse(startsAt) + 30 * 60_000),
          },
        });
      // Far away, where no other appointment can be.
      const now = new Date('2061-03-10T12:00:00Z');
      await book(a.id, '2061-03-10T09:00:00Z', 'completed');
      await book(a.id, '2061-03-10T17:00:00Z', 'confirmed'); // later today
      await book(a.id, '2061-03-09T09:00:00Z', 'cancelled');
      await book(b.id, '2061-03-08T23:30:00Z', 'no_show'); // the 9th in Tunis
      await book(a.id, '2061-03-08T09:00:00Z', 'rescheduled'); // left out
      await book(b.id, '2061-03-03T23:00:00Z', 'completed'); // first moment
      await book(b.id, '2061-03-03T22:30:00Z', 'completed'); // too early
      await book(b.id, '2061-03-10T23:00:00Z', 'pending'); // tomorrow

      const insights = new InsightsService(tx as unknown as PrismaService);
      const week = await insights.numbers({ days: 7 }, now);
      expect(week.appointments).toEqual({
        total: 5,
        completed: 2,
        cancelled: 1,
        missed: 1,
        other: 1,
        byDay: [
          { day: '2061-03-04', count: 1 },
          { day: '2061-03-05', count: 0 },
          { day: '2061-03-06', count: 0 },
          { day: '2061-03-07', count: 0 },
          { day: '2061-03-08', count: 0 },
          { day: '2061-03-09', count: 2 },
          { day: '2061-03-10', count: 2 },
        ],
      });
      expect(week.specialties).toEqual([
        { name: a.specialty.name, count: 3 },
        { name: b.specialty.name, count: 2 },
      ]);
      const month = await insights.numbers({ days: 30 }, now);
      expect(month.appointments.total).toBe(6);
      expect(month.appointments.byDay).toHaveLength(30);
    }));

  it('counts the active accounts and what waits for the admin', () =>
    rolledBack(async (tx) => {
      const api = await startApi(tx, admin);
      const read = async () =>
        (await api.get('/admin/insights').expect(200)).body;
      const before = await read();
      expect(before.appointments.byDay).toHaveLength(30);
      await tx.user.create({ data: account('pharmacist', 'X') });
      await tx.user.create({
        data: { ...account('pharmacist', 'Y'), status: 'suspended' },
      });
      // A child: a patient without a login, so not an account.
      await tx.user.create({
        data: { ...account('patient', 'Z'), email: null, passwordHash: null },
      });
      const after = await read();
      expect(after.now.accounts.pharmacist).toBe(
        (before.now.accounts.pharmacist ?? 0) + 1,
      );
      expect(after.now.accounts.patient).toBe(before.now.accounts.patient);
      expect(after.now).toMatchObject({
        doctorsToVerify: expect.any(Number),
        pharmacies: before.now.pharmacies,
        labs: before.now.labs,
        clinics: before.now.clinics,
      });
    }));

  it('shows who did what, but never which patient', () =>
    rolledBack(async (tx) => {
      const { tag, patient, a } = await setup(tx);
      const log = (
        actorId: string | null,
        action: string,
        at: string,
        purpose?: string,
      ) =>
        tx.auditLog.create({
          data: {
            actorId,
            action,
            purpose,
            resourceType: 'patient',
            resourceId: patient.id,
            createdAt: new Date(at),
          },
        });
      await log(patient.userId, 'record_share.granted', '2061-03-08T23:00:00Z');
      await log(a.userId, 'medical_record.read', '2061-03-09T10:00:00Z');
      await log(a.userId, 'family_child.created', '2061-03-09T11:00:00Z');
      // The same doctor opens the record of a relative, then changes a password.
      await log(
        a.userId,
        'medical_record.read',
        '2061-03-09T12:00:00Z',
        'personal',
      );
      await log(a.userId, 'account.password_reset', '2061-03-09T13:00:00Z');
      await log(null, 'specialty.created', '2061-03-09T22:59:59Z');
      await log(a.userId, 'medical_record.read', '2061-03-09T23:00:00Z');

      const api = await startApi(tx, admin);
      const read = async (query: string) =>
        (await api.get(`/admin/history?${query}`).expect(200)).body;
      const day = await read('from=2061-03-09&to=2061-03-09');
      expect(
        day.items.map((row: { action: string; actor: unknown }) => [
          row.action,
          row.actor,
        ]),
      ).toEqual([
        ['specialty.created', null],
        ['account.password_reset', { role: 'doctor', name: null }],
        // A doctor, but for their own family: shown as any patient.
        ['medical_record.read', { role: 'patient', name: null }],
        ['family_child.created', { role: 'patient', name: null }],
        ['medical_record.read', { role: 'doctor', name: `Test A-${tag}` }],
        ['record_share.granted', { role: 'patient', name: null }],
      ]);
      const sent = JSON.stringify(day);
      expect(sent).not.toContain(patient.user.lastName);
      expect(sent).not.toContain(patient.id);
      expect(sent).not.toContain(patient.userId);

      expect((await read('from=2061-03-09&type=health')).total).toBe(4);
      expect((await read('from=2061-03-09&type=family')).total).toBe(1);
      expect((await read('from=2061-03-09&type=lists')).total).toBe(1);
      expect((await read('from=2061-03-09&type=accounts')).total).toBe(1);
      expect(await read('from=2061-03-09&page=2')).toMatchObject({
        items: [],
        total: 7,
      });
    }));
});
