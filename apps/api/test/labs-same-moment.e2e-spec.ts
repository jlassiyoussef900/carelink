import { PrismaPg } from '@prisma/adapter-pg';
import type { PasswordService } from '../src/auth/password.service.js';
import type { AuthUser } from '../src/common/current-user.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { LabsService } from '../src/labs/labs.service.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

const pdf = Buffer.from('%PDF-1.4\n% fake lab result\n%%EOF\n');

/**
 * Needs two real transactions at once, so it can't be rolled back like the
 * other tests. It deletes everything it creates.
 */
describe.skipIf(!process.env.DATABASE_URL)(
  'a lab result at the same moment',
  () => {
    let prisma: PrismaClient;

    beforeAll(() => {
      prisma = new PrismaClient({
        adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
      });
    });
    afterAll(() => prisma.$disconnect());

    it('does not reach an account deleted while it waits', async () => {
      const tag = `lab-moment-${crypto.randomUUID()}`;
      const city = await prisma.city.create({
        data: { name: tag, governorate: tag },
      });
      const userIds: string[] = [];
      try {
        const lab = await prisma.lab.create({
          data: { name: tag, cityId: city.id, address: 'x' },
        });
        const labUser = await prisma.user.create({
          data: {
            email: `${tag}-lab@test.invalid`,
            passwordHash: 'x',
            firstName: 'Test',
            lastName: 'Lab',
            roles: { create: { role: 'lab' } },
            labs: { create: { labId: lab.id } },
          },
        });
        userIds.push(labUser.id);
        const patient = await prisma.patientProfile.create({
          data: {
            user: {
              create: {
                email: `${tag}-patient@test.invalid`,
                passwordHash: 'x',
                firstName: 'Test',
                lastName: 'Patient',
              },
            },
            labLinks: { create: { labId: lab.id } },
          },
        });
        userIds.push(patient.userId);
        const labs = new LabsService(
          prisma as unknown as PrismaService,
          {} as PasswordService,
        );
        const asLab: AuthUser = { id: labUser.id, roles: ['lab'] };

        // The deletion holds the patient's lock, like the account deletion does.
        let send: Promise<unknown> | undefined;
        await prisma.$transaction(
          async (tx) => {
            await tx.$queryRaw`SELECT id FROM patient_profiles WHERE id = ${patient.id}::uuid FOR UPDATE`;
            send = labs
              .sendResult(
                asLab,
                lab.id,
                {
                  patientId: patient.id,
                  title: 'Résultat',
                  documentDate: null,
                },
                { buffer: pdf },
              )
              .catch((error: unknown) => error);
            await new Promise((resolve) => setTimeout(resolve, 500));
            await tx.user.update({
              where: { id: patient.userId },
              data: { status: 'deleted', email: null, passwordHash: null },
            });
          },
          { maxWait: 15_000, timeout: 25_000 },
        );
        const result = await send;
        expect(result).toMatchObject({ status: 404 });
        expect(
          await prisma.document.count({ where: { patientId: patient.id } }),
        ).toBe(0);
      } finally {
        await prisma.document.deleteMany({
          where: { lab: { cityId: city.id } },
        });
        await prisma.user.deleteMany({ where: { id: { in: userIds } } });
        await prisma.lab.deleteMany({ where: { cityId: city.id } });
        await prisma.city.delete({ where: { id: city.id } });
      }
    });
  },
);
