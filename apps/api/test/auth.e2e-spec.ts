import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { configureApp } from '../src/setup.js';

// Uses the shared database: every account it creates is deleted in afterAll.
describe.skipIf(!process.env.DATABASE_URL)('auth (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const created: string[] = [];
  const email = () => `e2e-${randomUUID()}@carelink.test`;
  const password = 'e2e-password-123';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: created } } });
    await app.close();
  });

  function register(body: Record<string, unknown>) {
    created.push(String(body.email).trim().toLowerCase());
    return request(app.getHttpServer()).post('/api/auth/register').send(body);
  }

  function setCookie(res: request.Response): string {
    const header = res.headers['set-cookie'] as unknown as string[];
    return header[0];
  }

  it('registers a patient, keeps them logged in, and logs out', async () => {
    const agent = request.agent(app.getHttpServer());
    const address = email();
    created.push(address);

    const res = await agent
      .post('/api/auth/register')
      .send({
        email: address.toUpperCase(),
        password,
        firstName: 'E2E',
        lastName: 'Patient',
        role: 'patient',
      })
      .expect(201);
    expect(res.body).toMatchObject({
      email: address,
      roles: ['patient'],
      hasDoctorProfile: false,
    });
    expect(res.body).not.toHaveProperty('passwordHash');
    expect(setCookie(res)).toMatch(/carelink_token=.+HttpOnly/);

    const profile = await prisma.patientProfile.findFirst({
      where: { user: { email: address } },
    });
    expect(profile).not.toBeNull();

    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.email).toBe(address);
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('registers a doctor without a doctor profile or patient profile', async () => {
    const address = email();
    const res = await register({
      email: address,
      password,
      firstName: 'E2E',
      lastName: 'Doctor',
      role: 'doctor',
    }).expect(201);
    expect(res.body).toMatchObject({
      roles: ['doctor'],
      hasDoctorProfile: false,
    });
    expect(
      await prisma.patientProfile.findFirst({
        where: { user: { email: address } },
      }),
    ).toBeNull();
  });

  it('refuses a duplicate email with 409', async () => {
    const address = email();
    const body = {
      email: address,
      password,
      firstName: 'A',
      lastName: 'B',
      role: 'patient',
    };
    await register(body).expect(201);
    await register(body).expect(409);
  });

  it.each([
    ['a self-registered admin', { role: 'admin' }],
    ['a short password', { password: 'short' }],
    ['an unknown field', { isAdmin: true }],
  ])('refuses %s with 400', async (_, override) => {
    await register({
      email: email(),
      password,
      firstName: 'A',
      lastName: 'B',
      role: 'patient',
      ...override,
    }).expect(400);
  });

  it('logs in with the right password only, and accepts a Bearer token', async () => {
    const address = email();
    await register({
      email: address,
      password,
      firstName: 'A',
      lastName: 'B',
      role: 'patient',
    }).expect(201);

    const wrong = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: address, password: 'not-the-password' })
      .expect(401);
    expect(wrong.body.message).toBe('E-mail ou mot de passe incorrect');

    const ok = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: address, password })
      .expect(200);
    const token = /carelink_token=([^;]+)/.exec(setCookie(ok))![1];

    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
  });

  it('explains in French what is wrong', async () => {
    const res = await register({
      email: `not an email ${randomUUID()}`,
      password: 'short',
      firstName: ' ',
      lastName: 'B',
      role: 'patient',
    }).expect(400);
    const text = JSON.stringify(res.body.message);
    expect(text).toContain('Écrivez une adresse e-mail valide');
    expect(text).toContain('au moins 8 caractères');
    expect(text).toContain('Écrivez votre prénom');
  });

  it('logs in a seeded demo account', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'sami@carelink.test', password: 'CareLink123!' })
      .expect(200);
  });
});

describe('sign-up limit', () => {
  it('allows 10 tries a minute from one address', async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();
    const app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    const tryIt = () =>
      request(app.getHttpServer()).post('/api/auth/register').send({});
    for (let i = 0; i < 10; i++) await tryIt().expect(400);
    await tryIt().expect(429);
    await app.close();
  });
});
