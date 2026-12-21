import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import argon2 from 'argon2';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import type { Prisma, Role } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { configureApp } from '../src/setup.js';
import { useRolledBack } from './rolled-back.js';

const password = 'e2e-password-123';
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
/** The smallest file with the parts of a JPEG, with or without a place in it. */
const jpeg = (place = '') =>
  Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    place
      ? Buffer.from([0xff, 0xe1, 0, place.length + 2, ...Buffer.from(place)])
      : Buffer.alloc(0),
    Buffer.from([0xff, 0xda, 0, 2, 1, 2, 3, 0xff, 0xd9]),
  ]);
const hour = 60 * 60 * 1000;

describe.skipIf(!process.env.DATABASE_URL)('account', () => {
  const rolledBack = useRolledBack();
  let passwordHash: string;
  beforeAll(async () => {
    passwordHash = await argon2.hash(password);
  });
  afterEach(() => vi.unstubAllEnvs());

  /** The real app: guards, cookies and limits included. */
  async function setup(tx: Prisma.TransactionClient) {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(tx)
      .compile();
    const app = module.createNestApplication();
    configureApp(app);
    await app.init();
    const http = () => request(app.getHttpServer());
    const newUser = (role: Role, data: Partial<Prisma.UserCreateInput> = {}) =>
      tx.user.create({
        data: {
          email: `${crypto.randomUUID()}@test.invalid`,
          passwordHash,
          firstName: 'Salma',
          lastName: 'Essai',
          phone: '20000000',
          roles: { create: { role } },
          ...data,
        },
      });
    const newPatient = async () => {
      const user = await newUser('patient');
      const profile = await tx.patientProfile.create({
        data: { userId: user.id, dateOfBirth: new Date('1990-01-01') },
      });
      return { ...user, email: user.email!, patientId: profile.id };
    };
    const newDoctor = async () => {
      const user = await newUser('doctor', { firstName: 'Dora' });
      const specialty = await tx.specialty.findFirstOrThrow();
      const city = await tx.city.findFirstOrThrow();
      const profile = await tx.doctorProfile.create({
        data: {
          userId: user.id,
          specialtyId: specialty.id,
          cityId: city.id,
          licenseNumber: crypto.randomUUID(),
          verificationStatus: 'verified',
        },
      });
      return { ...user, doctorId: profile.id };
    };
    const tokenFor = async (id: string, secondsAgo = 0) =>
      `Bearer ${await app.get(JwtService).signAsync({
        sub: id,
        iat: Math.floor(Date.now() / 1000) - secondsAgo,
      })}`;
    const forgot = (email: string) =>
      http().post('/api/auth/forgot-password').send({ email });
    const reset = (token: string, newPassword = 'a-new-password') =>
      http()
        .post('/api/auth/reset-password')
        .send({ token, password: newPassword });
    /** The tokens in the outbox, newest first. */
    const tokens = async () => {
      const { body } = await http().get('/api/dev/outbox').expect(200);
      return (body as { link: string }[]).map(
        ({ link }) => link.split('#token=')[1],
      );
    };
    return {
      http,
      newUser,
      newPatient,
      newDoctor,
      tokenFor,
      forgot,
      reset,
      tokens,
    };
  }

  describe('forgotten password', () => {
    it('sends a link that works once and ends the old sessions', () =>
      rolledBack(async (tx) => {
        const { http, newPatient, tokenFor, forgot, reset, tokens } =
          await setup(tx);
        const user = await newPatient();
        const old = await tokenFor(user.id, 5);
        const me = (auth: string) =>
          http().get('/api/auth/me').set('Authorization', auth);
        await me(old).expect(200);

        await forgot(` ${user.email.toUpperCase()} `).expect(204);
        const [token] = await tokens();
        const stored = await tx.passwordReset.findMany({
          where: { userId: user.id },
        });
        expect(stored).toHaveLength(1);
        expect(JSON.stringify(stored)).not.toContain(token);

        await reset(token).expect(204);
        await reset(token).expect(400);
        await me(old).expect(401);
        const login = (pw: string) =>
          http()
            .post('/api/auth/login')
            .send({ email: user.email, password: pw });
        await login(password).expect(401);
        await login('a-new-password').expect(200);
        await me(await tokenFor(user.id)).expect(200);
      }));

    it('answers the same for an unknown and a suspended account', () =>
      rolledBack(async (tx) => {
        const { newUser, forgot, tokens } = await setup(tx);
        const suspended = await newUser('patient', { status: 'suspended' });
        await forgot('nobody@test.invalid').expect(204);
        await forgot(suspended.email!).expect(204);
        await forgot('not an email').expect(400);
        expect(await tokens()).toEqual([]);
      }));

    it('refuses an old link, a short password and an unknown token', () =>
      rolledBack(async (tx) => {
        const { newPatient, forgot, reset, tokens } = await setup(tx);
        const user = await newPatient();
        await forgot(user.email).expect(204);
        const [token] = await tokens();
        await reset(token, 'short').expect(400);
        await reset('x'.repeat(43)).expect(400);
        await tx.passwordReset.updateMany({
          where: { userId: user.id },
          // now() in a transaction is when it began.
          data: { expiresAt: new Date(Date.now() - hour) },
        });
        await reset(token).expect(400);
      }));

    it('sends at most 5 links an hour to one account', () =>
      rolledBack(async (tx) => {
        const { newPatient, forgot, tokens } = await setup(tx);
        const user = await newPatient();
        await tx.passwordReset.createMany({
          data: Array.from({ length: 5 }, () => ({
            tokenHash: crypto.randomUUID(),
            userId: user.id,
            expiresAt: new Date(Date.now() + hour),
          })),
        });
        await forgot(user.email).expect(204);
        expect(await tokens()).toEqual([]);
      }));

    it('allows 5 calls a minute, and closes the outbox in production', () =>
      rolledBack(async (tx) => {
        const { http, forgot } = await setup(tx);
        for (let i = 0; i < 5; i++) await forgot('a@test.invalid').expect(204);
        await forgot('a@test.invalid').expect(429);
        vi.stubEnv('NODE_ENV', 'production');
        await http().get('/api/dev/outbox').expect(404);
      }));
  });

  describe('photo', () => {
    it('is saved, replaced and removed by its owner only', () =>
      rolledBack(async (tx) => {
        const { http, newPatient, tokenFor } = await setup(tx);
        const user = await newPatient();
        const other = await newPatient();
        const auth = await tokenFor(user.id);
        const path = '/api/account/photo';
        const upload = (file: Buffer) =>
          http()
            .post(path)
            .set('Authorization', auth)
            .attach('file', file, 'x.jpg');
        await http().get(path).expect(401);
        await http().get(path).set('Authorization', auth).expect(404);
        await upload(Buffer.from('<svg onload=alert(1)>')).expect(400);
        await upload(png).expect(400);
        const tooBig = Buffer.concat([jpeg(), Buffer.alloc(2 * 1024 * 1024)]);
        await upload(tooBig).expect(413);

        const first = await upload(jpeg()).expect(201);
        const second = await upload(jpeg('GPS 36.8, 10.2')).expect(201);
        expect(second.body.photoId).not.toBe(first.body.photoId);
        expect(
          await tx.photo.count({ where: { id: first.body.photoId } }),
        ).toBe(0);
        const got = await http()
          .get(path)
          .set('Authorization', auth)
          .expect(200);
        expect(got.headers['content-type']).toBe('image/jpeg');
        // Saved without the place.
        expect(got.body).toEqual(jpeg());
        await http()
          .get(path)
          .set('Authorization', await tokenFor(other.id))
          .expect(404);
        const me = await http().get('/api/auth/me').set('Authorization', auth);
        expect(me.body.photoId).toBe(second.body.photoId);

        await http().delete(path).set('Authorization', auth).expect(204);
        await http().get(path).set('Authorization', auth).expect(404);
      }));

    it('is public for a doctor, only while the doctor is', () =>
      rolledBack(async (tx) => {
        const { http, newDoctor, tokenFor } = await setup(tx);
        const doctor = await newDoctor();
        const photo = `/api/doctors/${doctor.doctorId}/photo`;
        await http().get(photo).expect(404);
        const saved = await http()
          .post('/api/account/photo')
          .set('Authorization', await tokenFor(doctor.id))
          .attach('file', jpeg(), 'x.jpg')
          .expect(201);
        await http().get(photo).expect(200);
        const page = await http().get(`/api/doctors/${doctor.doctorId}`);
        expect(page.body.photoId).toBe(saved.body.photoId);
        await tx.doctorProfile.update({
          where: { id: doctor.doctorId },
          data: { verificationStatus: 'rejected' },
        });
        await http().get(photo).expect(404);
      }));
  });

  describe('deletion', () => {
    it('removes the identity, keeps the history and closes every access', () =>
      rolledBack(async (tx) => {
        const { http, newPatient, newDoctor, tokenFor } = await setup(tx);
        const user = await newPatient();
        const helper = await newPatient();
        const doctor = await newDoctor();
        const { patientId } = user;
        const auth = await tokenFor(user.id);
        const book = (
          status: 'completed' | 'confirmed' | 'pending',
          inHours: number,
        ) => {
          const startsAt = new Date(Date.now() + inHours * hour);
          return tx.appointment.create({
            data: {
              patientId,
              doctorId: doctor.doctorId,
              startsAt,
              endsAt: new Date(startsAt.getTime() + hour / 2),
              status,
            },
          });
        };
        const past = await book('completed', -48);
        const confirmed = await book('confirmed', 48);
        const move = await book('pending', 72);
        await tx.appointment.update({
          where: { id: move.id },
          data: { rescheduledFromId: confirmed.id },
        });
        const entry = {
          patientId,
          title: 'Essai',
          occurredOn: new Date('2026-01-02'),
        };
        await tx.medicalEntry.create({
          data: {
            ...entry,
            kind: 'condition',
            source: 'patient',
            authorId: user.id,
          },
        });
        const summary = await tx.medicalEntry.create({
          data: {
            ...entry,
            kind: 'consultation',
            details: 'Repos',
            source: 'doctor',
            authorId: doctor.id,
            appointmentId: past.id,
          },
        });
        await tx.recordShare.create({
          data: { patientId, doctorId: doctor.doctorId },
        });
        await tx.treatment.create({
          data: {
            patientId,
            name: 'Essai',
            dose: '1',
            times: [480],
            startDate: new Date('2026-01-01'),
          },
        });
        await tx.expense.create({
          data: {
            patientId,
            spentOn: new Date('2026-01-02'),
            category: 'other',
            amountMillimes: 1000,
          },
        });
        const waited = await tx.medicine.create({
          data: {
            name: `Attendu-${crypto.randomUUID()}`,
            molecule: 'Test',
            dosage: '1 g',
            form: 'comprimé',
            stock: 'out_of_stock',
            searchText: 'attendu',
          },
        });
        await tx.stockAlert.create({
          data: { patientId, medicineId: waited.id },
        });
        await tx.document.create({
          data: {
            patientId,
            title: 'Essai',
            category: 'other',
            mimeType: 'image/png',
            sizeBytes: png.length,
            content: { create: { data: new Uint8Array(png) } },
          },
        });
        await http()
          .post('/api/account/photo')
          .set('Authorization', auth)
          .attach('file', jpeg(), 'x.jpg')
          .expect(201);
        await http()
          .post('/api/family/caregivers')
          .set('Authorization', auth)
          .send({
            email: helper.email,
            relationship: 'sibling',
            can: { appointments: true, treatments: false, record: false },
          })
          .expect(201);

        const remove = (pw: string) =>
          http()
            .post('/api/account/delete')
            .set('Authorization', auth)
            .send({ password: pw });
        await remove('not-the-password').expect(403);
        const done = await remove(password).expect(204);
        expect(done.headers['set-cookie'][0]).toMatch(/^carelink_token=;/);

        // Gone
        const after = await tx.user.findUniqueOrThrow({
          where: { id: user.id },
          include: { patientProfile: true },
        });
        expect(after).toMatchObject({
          email: null,
          passwordHash: null,
          phone: null,
          photoId: null,
          firstName: 'Compte',
          lastName: 'supprimé',
          status: 'deleted',
          patientProfile: { dateOfBirth: null, cityId: null },
        });
        await http().get('/api/auth/me').set('Authorization', auth).expect(401);
        await http()
          .post('/api/auth/login')
          .send({ email: user.email, password })
          .expect(401);
        expect(await tx.document.count({ where: { patientId } })).toBe(0);
        expect(await tx.treatment.count({ where: { patientId } })).toBe(0);
        expect(await tx.expense.count({ where: { patientId } })).toBe(0);
        expect(await tx.stockAlert.count({ where: { patientId } })).toBe(0);
        const told = await tx.notification.findMany({
          where: { userId: helper.id },
        });
        expect(told.map((n) => n.type)).toEqual(['family_update']);
        expect(JSON.stringify(told)).not.toContain('Salma');

        // Kept
        const entries = await tx.medicalEntry.findMany({
          where: { patientId },
        });
        expect(entries.map((e) => e.id)).toEqual([summary.id]);
        const appointments = await tx.appointment.findMany({
          where: { patientId },
          orderBy: { startsAt: 'asc' },
        });
        expect(appointments.map((a) => a.status)).toEqual([
          'completed',
          'cancelled',
          'cancelled',
        ]);
        const { body } = await http()
          .get(`/api/appointments/${past.id}`)
          .set('Authorization', await tokenFor(doctor.id))
          .expect(200);
        expect(body.patient).toMatchObject({
          firstName: 'Compte',
          lastName: 'supprimé',
        });

        // Closed, and the clinic knows
        expect(
          await tx.recordShare.count({ where: { patientId, revokedAt: null } }),
        ).toBe(0);
        expect(
          await tx.familyLink.count({
            where: { patientId, status: { not: 'ended' } },
          }),
        ).toBe(0);
        expect(
          await tx.notification.count({
            where: { userId: doctor.id, type: 'appointment_cancelled' },
          }),
        ).toBe(2);
        expect(
          await tx.auditLog.count({
            where: { actorId: user.id, action: 'account.deleted' },
          }),
        ).toBe(1);
      }));

    it('is refused for a guardian, a patient at the clinic and a doctor', () =>
      rolledBack(async (tx) => {
        const { http, newPatient, newDoctor, tokenFor } = await setup(tx);
        const remove = async (id: string) =>
          (
            await http()
              .post('/api/account/delete')
              .set('Authorization', await tokenFor(id))
              .send({ password })
          ).status;
        const doctor = await newDoctor();
        expect(await remove(doctor.id)).toBe(403);

        const guardian = await newPatient();
        await http()
          .post('/api/family/children')
          .set('Authorization', await tokenFor(guardian.id))
          .send({
            firstName: 'Lou',
            lastName: 'Essai',
            dateOfBirth: '2020-01-01',
            relationship: 'parent',
            guardianConfirmed: true,
          })
          .expect(201);
        expect(await remove(guardian.id)).toBe(409);

        const waiting = await newPatient();
        const startsAt = new Date(Date.now() + 1000);
        await tx.appointment.create({
          data: {
            patientId: waiting.patientId,
            doctorId: doctor.doctorId,
            startsAt,
            endsAt: new Date(startsAt.getTime() + hour / 2),
            status: 'checked_in',
            checkedInAt: new Date(),
          },
        });
        expect(await remove(waiting.id)).toBe(409);
        expect(
          await tx.user.count({
            where: {
              id: { in: [doctor.id, guardian.id, waiting.id] },
              status: 'active',
            },
          }),
        ).toBe(3);
      }));
  });
});
