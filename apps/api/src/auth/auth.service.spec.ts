import { ConflictException, UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import type { PasswordService } from './password.service.js';

const row = {
  id: 'user-1',
  email: 'sami@carelink.test',
  firstName: 'Sami',
  lastName: 'Demo',
  phone: null,
  status: 'active',
  roles: [{ role: 'patient' }],
  doctorProfile: null,
  passwordHash: 'stored-hash',
};

const publicUser = {
  id: 'user-1',
  email: 'sami@carelink.test',
  firstName: 'Sami',
  lastName: 'Demo',
  phone: null,
  roles: ['patient'],
  hasDoctorProfile: false,
};

function setup() {
  const prisma = { user: { create: vi.fn(), findUnique: vi.fn() } };
  const passwords = { hash: vi.fn(async () => 'new-hash'), verify: vi.fn() };
  const jwt = { signAsync: vi.fn(async () => 'signed-token') };
  const service = new AuthService(
    prisma as unknown as PrismaService,
    passwords as unknown as PasswordService,
    jwt as unknown as JwtService,
  );
  return { prisma, passwords, jwt, service };
}

const registerInput = {
  email: '  Sami@CareLink.TEST ',
  password: 'long-enough',
  firstName: 'Sami',
  lastName: 'Demo',
  role: 'patient' as const,
};

describe('AuthService.register', () => {
  it('stores a lowercase email, a hash, the role and an empty patient profile', async () => {
    const { prisma, service } = setup();
    prisma.user.create.mockResolvedValue(row);

    await expect(service.register(registerInput)).resolves.toEqual(publicUser);

    const { data } = prisma.user.create.mock.calls[0][0];
    expect(data).toMatchObject({
      email: 'sami@carelink.test',
      passwordHash: 'new-hash',
      roles: { create: { role: 'patient' } },
      patientProfile: { create: {} },
    });
  });

  it('gives a doctor the doctor role and no patient profile', async () => {
    const { prisma, service } = setup();
    prisma.user.create.mockResolvedValue({
      ...row,
      roles: [{ role: 'doctor' }],
    });

    const user = await service.register({ ...registerInput, role: 'doctor' });

    const { data } = prisma.user.create.mock.calls[0][0];
    expect(data.roles).toEqual({ create: { role: 'doctor' } });
    expect(data.patientProfile).toBeUndefined();
    expect(user.hasDoctorProfile).toBe(false);
  });

  it('turns a duplicate email into 409', async () => {
    const { prisma, service } = setup();
    prisma.user.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '7',
      }),
    );

    await expect(service.register(registerInput)).rejects.toThrow(
      ConflictException,
    );
  });

  it('never returns the password hash', async () => {
    const { prisma, service } = setup();
    prisma.user.create.mockResolvedValue(row);
    expect(await service.register(registerInput)).not.toHaveProperty(
      'passwordHash',
    );
  });
});

describe('AuthService.validateCredentials', () => {
  it('looks the user up by lowercase email and returns them', async () => {
    const { prisma, passwords, service } = setup();
    prisma.user.findUnique.mockResolvedValue(row);
    passwords.verify.mockResolvedValue(true);

    await expect(
      service.validateCredentials(' SAMI@carelink.test', 'pw'),
    ).resolves.toEqual(publicUser);
    expect(prisma.user.findUnique.mock.calls[0][0].where).toEqual({
      email: 'sami@carelink.test',
    });
  });

  it.each([
    ['an unknown email', null, false],
    ['a wrong password', row, false],
    ['a suspended account', { ...row, status: 'suspended' }, true],
  ])('gives the same 401 for %s', async (_, found, passwordOk) => {
    const { prisma, passwords, service } = setup();
    prisma.user.findUnique.mockResolvedValue(found);
    passwords.verify.mockResolvedValue(passwordOk);

    const attempt = service.validateCredentials('sami@carelink.test', 'pw');
    await expect(attempt).rejects.toThrow(UnauthorizedException);
    await expect(attempt).rejects.toThrow('Invalid email or password');
  });

  it('still checks a password when the email is unknown (same timing)', async () => {
    const { prisma, passwords, service } = setup();
    prisma.user.findUnique.mockResolvedValue(null);
    passwords.verify.mockResolvedValue(false);

    await service
      .validateCredentials('nobody@carelink.test', 'pw')
      .catch(() => undefined);
    expect(passwords.verify).toHaveBeenCalledWith('pw', undefined);
  });
});

describe('AuthService.findActiveUser', () => {
  it('returns null for a suspended or missing user', async () => {
    const { prisma, service } = setup();
    prisma.user.findUnique.mockResolvedValueOnce({
      ...row,
      status: 'suspended',
    });
    prisma.user.findUnique.mockResolvedValueOnce(null);
    await expect(service.findActiveUser('user-1')).resolves.toBeNull();
    await expect(service.findActiveUser('user-1')).resolves.toBeNull();
  });

  it('returns the public user when active', async () => {
    const { prisma, service } = setup();
    prisma.user.findUnique.mockResolvedValue(row);
    await expect(service.findActiveUser('user-1')).resolves.toEqual(
      publicUser,
    );
  });
});

describe('AuthService.issueToken', () => {
  it('signs a token whose only claim is the user id', async () => {
    const { jwt, service } = setup();
    await expect(service.issueToken('user-1')).resolves.toBe('signed-token');
    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: 'user-1' });
  });
});
