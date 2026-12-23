import { PrismaPg } from '@prisma/adapter-pg';
import { ClinicMembersService } from '../src/clinics/members.service.js';
import type { AuthUser } from '../src/common/current-user.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * Needs two real transactions at once, so it can't be rolled back like the
 * other tests. It deletes everything it creates.
 */
describe.skipIf(!process.env.DATABASE_URL)(
  'two clinics accepted at the same moment',
  () => {
    let prisma: PrismaClient;

    beforeAll(() => {
      prisma = new PrismaClient({
        adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
      });
    });
    afterAll(() => prisma.$disconnect());

    it('lets one pass and refuses the other', async () => {
      const tag = `clinic-moment-${crypto.randomUUID()}`;
      const city = await prisma.city.create({
        data: { name: tag, governorate: tag },
      });
      const specialty = await prisma.specialty.create({ data: { name: tag } });
      let userId: string | undefined;
      try {
        const doctor = await prisma.doctorProfile.create({
          data: {
            licenseNumber: tag,
            verificationStatus: 'verified',
            specialty: { connect: { id: specialty.id } },
            city: { connect: { id: city.id } },
            user: {
              create: {
                email: `${tag}@test.invalid`,
                passwordHash: 'x',
                firstName: 'Test',
                lastName: 'Doctor',
              },
            },
          },
        });
        userId = doctor.userId;
        const members = new ClinicMembersService(
          prisma as unknown as PrismaService,
        );
        const asDoctor: AuthUser = { id: userId, roles: ['doctor'] };
        const clinics = await Promise.all(
          ['a', 'b'].map((name) =>
            prisma.clinic.create({
              data: {
                name: `${tag}-${name}`,
                cityId: city.id,
                address: 'x',
                doctors: { create: { doctorId: doctor.id } },
              },
            }),
          ),
        );

        for (let round = 0; round < 5; round++) {
          await prisma.clinicDoctor.updateMany({
            where: { doctorId: doctor.id },
            data: { acceptedAt: null },
          });
          const results = await Promise.all(
            clinics.map(({ id }) =>
              members.accept(asDoctor, id).then(
                () => 204,
                (error: { status?: number }) => error.status,
              ),
            ),
          );
          expect(results.toSorted()).toEqual([204, 409]);
          expect(
            await prisma.clinicDoctor.count({
              where: { doctorId: doctor.id, acceptedAt: { not: null } },
            }),
          ).toBe(1);
        }
      } finally {
        if (userId)
          await prisma.auditLog.deleteMany({ where: { actorId: userId } });
        await prisma.clinic.deleteMany({ where: { cityId: city.id } });
        if (userId) await prisma.user.delete({ where: { id: userId } });
        await prisma.specialty.delete({ where: { id: specialty.id } });
        await prisma.city.delete({ where: { id: city.id } });
      }
    });
  },
);
