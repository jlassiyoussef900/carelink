import type { AuthUser } from '../src/common/current-user.js';
import type { Prisma, Role } from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anyId = '01a27b13-0000-7000-8000-000000000000';
const record = '/patients/me/record';
const doctorRecord = (patientId: string) =>
  `/doctors/me/patients/${patientId}/record`;
const asthma = { kind: 'condition', title: 'Asthme', occurredOn: '2015-03-01' };
const penicillin = {
  kind: 'allergy',
  title: 'Pénicilline',
  occurredOn: '2020-01-10',
  reaction: 'Urticaire',
  severity: 'moderate',
};

describe('medical record access', () => {
  it('needs a login', async () => {
    const api = await startApi({});
    await api.get(record).expect(401);
    await api.get('/doctors/me/patients').expect(401);
  });

  it('is only for patients, and the doctor routes only for doctors', async () => {
    for (const role of ['doctor', 'secretary', 'admin'] as const) {
      const api = await startApi({}, { id: anyId, roles: [role] });
      await api.get(record).expect(403);
    }
    for (const role of ['patient', 'secretary', 'admin'] as const) {
      const api = await startApi({}, { id: anyId, roles: [role] });
      await api.get('/doctors/me/patients').expect(403);
      await api.get(doctorRecord(anyId)).expect(403);
    }
  });

  it.each([
    ['an unknown kind', { kind: 'note', title: 'x', occurredOn: '2020-01-01' }],
    ['a date in the future', { ...asthma, occurredOn: '2099-01-01' }],
    ['a field of another kind', { ...asthma, dose: '1' }],
  ])('rejects %s', async (_, body) => {
    const api = await startApi({}, { id: anyId, roles: ['patient'] });
    await api.post(record).send(body).expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('medical record', () => {
  const rolledBack = useRolledBack();

  async function setup(tx: Prisma.TransactionClient) {
    const name = crypto.randomUUID();
    const city = await tx.city.create({ data: { name, governorate: name } });
    const specialty = await tx.specialty.create({ data: { name } });
    const newUser = (role: Role) => ({
      create: {
        email: `${crypto.randomUUID()}@test.invalid`,
        passwordHash: 'x',
        firstName: 'Test',
        lastName: role,
        roles: { create: { role } },
      },
    });
    const newDoctor = () =>
      tx.doctorProfile.create({
        data: {
          licenseNumber: crypto.randomUUID(),
          verificationStatus: 'verified',
          user: newUser('doctor'),
          city: { connect: { id: city.id } },
          specialty: { connect: { id: specialty.id } },
        },
      });
    const newPatient = () =>
      tx.patientProfile.create({ data: { user: newUser('patient') } });
    const as = (id: string, role: Role) => {
      const user: AuthUser = { id, roles: [role] };
      return startApi(tx, user);
    };
    const appointment = (
      doctorId: string,
      patientId: string,
      status: 'confirmed' | 'completed' | 'cancelled',
      startsAt = '2026-12-01T08:00:00.000Z',
    ) =>
      tx.appointment.create({
        data: {
          doctorId,
          patientId,
          status,
          startsAt: new Date(startsAt),
          endsAt: new Date(new Date(startsAt).getTime() + 30 * 60_000),
        },
      });
    const doctor = await newDoctor();
    const patient = await newPatient();
    const share = () =>
      tx.recordShare.create({
        data: { patientId: patient.id, doctorId: doctor.id },
      });
    return {
      doctor,
      patient,
      newDoctor,
      newPatient,
      appointment,
      share,
      as,
      asPatient: () => as(patient.userId, 'patient'),
      asDoctor: () => as(doctor.userId, 'doctor'),
      audit: (action: string) =>
        tx.auditLog.count({ where: { action, actorId: { not: null } } }),
    };
  }

  it('lets the patient add, correct and remove their own entries', () =>
    rolledBack(async (tx) => {
      const { asPatient } = await setup(tx);
      const api = await asPatient();

      const added = await api.post(record).send(asthma).expect(201);
      expect(added.body).toMatchObject({
        kind: 'condition',
        title: 'Asthme',
        occurredOn: '2015-03-01',
        source: 'patient',
        corrected: false,
        canChange: true,
      });

      const corrected = await api
        .post(`${record}/${added.body.id}/correction`)
        .send({ ...asthma, title: 'Asthme léger' })
        .expect(201);
      expect(corrected.body).toMatchObject({
        title: 'Asthme léger',
        corrected: true,
      });
      // The old version is kept, but not shown.
      const old = await tx.medicalEntry.findUniqueOrThrow({
        where: { id: added.body.id as string },
      });
      expect(old.status).toBe('replaced');
      // A replaced entry can't be corrected again.
      await api
        .post(`${record}/${added.body.id}/correction`)
        .send(asthma)
        .expect(404);
      // A correction keeps the kind.
      await api
        .post(`${record}/${corrected.body.id}/correction`)
        .send(penicillin)
        .expect(400);

      await api.post(record).send(penicillin).expect(201);
      await api.delete(`${record}/${corrected.body.id}`).expect(204);

      const timeline = await api.get(record).expect(200);
      expect(
        timeline.body.entries.map((e: { title: string }) => e.title),
      ).toEqual(['Pénicilline']);
      const removed = await tx.medicalEntry.findUniqueOrThrow({
        where: { id: corrected.body.id as string },
      });
      expect(removed.status).toBe('entered_in_error');
      const allergies = await api.get(`${record}?kind=allergy`).expect(200);
      expect(allergies.body.entries).toHaveLength(1);
      const none = await api.get(`${record}?kind=vaccination`).expect(200);
      expect(none.body.entries).toEqual([]);
    }));

  it("doesn't let a patient write a consultation summary", () =>
    rolledBack(async (tx) => {
      const { asPatient } = await setup(tx);
      await (
        await asPatient()
      )
        .post(record)
        .send({
          kind: 'consultation',
          appointmentId: anyId,
          title: 'Toux',
          details: 'x',
        })
        .expect(403);
    }));

  it('hides the record from a doctor until the patient shares it', () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      const patient = await s.asPatient();
      const doctor = await s.asDoctor();
      await patient.post(record).send(asthma).expect(201);

      await doctor.get(doctorRecord(s.patient.id)).expect(404);
      await doctor
        .post(doctorRecord(s.patient.id))
        .send(penicillin)
        .expect(404);
      expect(
        (await doctor.get('/doctors/me/patients').expect(200)).body,
      ).toEqual([]);

      // Sharing needs an appointment that wasn't cancelled.
      await s.appointment(s.doctor.id, s.patient.id, 'cancelled');
      await patient
        .post(`${record}/shares`)
        .send({ doctorId: s.doctor.id })
        .expect(403);
      await s.appointment(s.doctor.id, s.patient.id, 'confirmed');
      const shares = await patient.get(`${record}/shares`).expect(200);
      expect(shares.body.doctors).toEqual([
        expect.objectContaining({ id: s.doctor.id, sharedAt: null }),
      ]);
      await patient
        .post(`${record}/shares`)
        .send({ doctorId: s.doctor.id })
        .expect(201);
      await patient
        .post(`${record}/shares`)
        .send({ doctorId: s.doctor.id })
        .expect(409);

      const list = await doctor.get('/doctors/me/patients').expect(200);
      expect(list.body).toEqual([
        expect.objectContaining({ id: s.patient.id }),
      ]);
      const before = await s.audit('medical_record.read');
      const read = await doctor.get(doctorRecord(s.patient.id)).expect(200);
      expect(read.body.entries).toEqual([
        expect.objectContaining({ title: 'Asthme', canChange: false }),
      ]);
      expect(await s.audit('medical_record.read')).toBe(before + 1);

      // Withdrawn: the doctor sees nothing again.
      await patient.delete(`${record}/shares/${s.doctor.id}`).expect(204);
      await patient.delete(`${record}/shares/${s.doctor.id}`).expect(404);
      await doctor.get(doctorRecord(s.patient.id)).expect(404);
      // Sharing again adds a row; the history stays.
      await patient
        .post(`${record}/shares`)
        .send({ doctorId: s.doctor.id })
        .expect(201);
      expect(
        await tx.recordShare.count({ where: { patientId: s.patient.id } }),
      ).toBe(2);
    }));

  it('lets a doctor with a share write, and only change what they wrote', () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      await s.share();
      const patient = await s.asPatient();
      const doctor = await s.asDoctor();
      const mine = await patient.post(record).send(asthma).expect(201);

      const theirs = await doctor
        .post(doctorRecord(s.patient.id))
        .send(penicillin)
        .expect(201);
      expect(theirs.body).toMatchObject({
        source: 'doctor',
        author: { firstName: 'Test', lastName: 'doctor' },
        canChange: true,
      });

      // Each one changes only their own entries.
      await doctor
        .post(`${doctorRecord(s.patient.id)}/${mine.body.id}/correction`)
        .send(asthma)
        .expect(403);
      await doctor
        .delete(`${doctorRecord(s.patient.id)}/${mine.body.id}`)
        .expect(403);
      await patient
        .post(`${record}/${theirs.body.id}/correction`)
        .send(penicillin)
        .expect(403);
      await patient.delete(`${record}/${theirs.body.id}`).expect(403);
      const seen = await patient.get(record).expect(200);
      expect(
        seen.body.entries.find((e: { id: string }) => e.id === theirs.body.id),
      ).toMatchObject({ canChange: false });

      await doctor
        .post(`${doctorRecord(s.patient.id)}/${theirs.body.id}/correction`)
        .send({ ...penicillin, severity: 'severe' })
        .expect(201);

      // Another doctor, without a share, can't touch it.
      const other = await s.newDoctor();
      await (
        await s.as(other.userId, 'doctor')
      )
        .delete(`${doctorRecord(s.patient.id)}/${theirs.body.id}`)
        .expect(404);
    }));

  it('takes one summary per completed appointment of this doctor', () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      await s.share();
      const doctor = await s.asDoctor();
      const done = await s.appointment(s.doctor.id, s.patient.id, 'completed');
      const coming = await s.appointment(
        s.doctor.id,
        s.patient.id,
        'confirmed',
        '2030-01-07T08:00:00.000Z',
      );
      const otherDoctor = await s.newDoctor();
      const elsewhere = await s.appointment(
        otherDoctor.id,
        s.patient.id,
        'completed',
      );
      const summary = (appointmentId: string) => ({
        kind: 'consultation',
        appointmentId,
        title: 'Toux',
        details: 'Bronchite. Repos et sirop.',
        followUpOn: '2030-02-01',
      });

      const before = await doctor.get(doctorRecord(s.patient.id)).expect(200);
      expect(before.body.toSummarize).toEqual([
        expect.objectContaining({ id: done.id }),
      ]);

      await doctor
        .post(doctorRecord(s.patient.id))
        .send(summary(coming.id))
        .expect(409);
      await doctor
        .post(doctorRecord(s.patient.id))
        .send(summary(elsewhere.id))
        .expect(409);
      // The follow-up can't be before the consultation (1 December).
      await doctor
        .post(doctorRecord(s.patient.id))
        .send({ ...summary(done.id), followUpOn: '2026-11-30' })
        .expect(400);
      const written = await doctor
        .post(doctorRecord(s.patient.id))
        .send(summary(done.id))
        .expect(201);
      // The day of the appointment, in Tunis.
      expect(written.body).toMatchObject({
        occurredOn: '2026-12-01',
        followUpOn: '2030-02-01',
        appointmentId: done.id,
      });
      await doctor
        .post(doctorRecord(s.patient.id))
        .send(summary(done.id))
        .expect(409);

      // A correction keeps the appointment, and frees nothing.
      await doctor
        .post(`${doctorRecord(s.patient.id)}/${written.body.id}/correction`)
        .send(summary(coming.id))
        .expect(400);
      await doctor
        .post(`${doctorRecord(s.patient.id)}/${written.body.id}/correction`)
        .send({ ...summary(done.id), details: 'Bronchite. Revoir dans 15 j.' })
        .expect(201);

      const after = await doctor.get(doctorRecord(s.patient.id)).expect(200);
      expect(after.body.toSummarize).toEqual([]);
      const seen = await (await s.asPatient()).get(record).expect(200);
      expect(seen.body.entries).toEqual([
        expect.objectContaining({
          kind: 'consultation',
          details: 'Bronchite. Revoir dans 15 j.',
          corrected: true,
        }),
      ]);
    }));

  it('writes every change and every share to the audit log', () =>
    rolledBack(async (tx) => {
      const s = await setup(tx);
      await s.appointment(s.doctor.id, s.patient.id, 'confirmed');
      const patient = await s.asPatient();
      const actions = async () =>
        (
          await tx.auditLog.findMany({
            where: { actorId: { in: [s.patient.userId, s.doctor.userId] } },
            orderBy: { createdAt: 'asc' },
            select: { action: true },
          })
        ).map((row) => row.action);

      const entry = await patient.post(record).send(asthma).expect(201);
      await patient
        .post(`${record}/${entry.body.id}/correction`)
        .send(asthma)
        .expect(201);
      await patient
        .post(`${record}/shares`)
        .send({ doctorId: s.doctor.id })
        .expect(201);
      await (await s.asDoctor()).get(doctorRecord(s.patient.id)).expect(200);
      await patient.delete(`${record}/shares/${s.doctor.id}`).expect(204);

      expect(await actions()).toEqual([
        'medical_entry.created',
        'medical_entry.corrected',
        'record_share.granted',
        'medical_record.read',
        'record_share.revoked',
      ]);
    }));
});
