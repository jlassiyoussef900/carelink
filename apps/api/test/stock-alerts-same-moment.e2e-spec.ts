import { PrismaPg } from '@prisma/adapter-pg';
import type { PasswordService } from '../src/auth/password.service.js';
import type { AuthUser } from '../src/common/current-user.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PharmaciesService } from '../src/pharmacies/pharmacies.service.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * Needs real transactions at once, so it can't be rolled back like the other
 * tests. It deletes everything it creates.
 */
describe.skipIf(!process.env.DATABASE_URL)(
  'a medicine back in two pharmacies at the same moment',
  () => {
    let prisma: PrismaClient;

    beforeAll(() => {
      prisma = new PrismaClient({
        adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
      });
    });
    afterAll(() => prisma.$disconnect());

    it('sends one notice only (SA-4)', async () => {
      const tag = `stock-moment-${crypto.randomUUID()}`;
      const city = await prisma.city.create({
        data: { name: tag, governorate: tag },
      });
      const userIds: string[] = [];
      let medicineId: string | undefined;
      try {
        const medicine = await prisma.medicine.create({
          data: {
            name: tag,
            molecule: tag,
            dosage: '1 g',
            form: 'comprimé',
            stock: 'out_of_stock',
            searchText: tag,
          },
        });
        medicineId = medicine.id;
        const staff: { pharmacyId: string; user: AuthUser }[] = [];
        for (const name of ['A', 'B']) {
          const pharmacy = await prisma.pharmacy.create({
            data: { name: `${tag} ${name}`, cityId: city.id, address: 'x' },
          });
          const user = await prisma.user.create({
            data: {
              email: `${tag}-${name.toLowerCase()}@test.invalid`,
              passwordHash: 'x',
              firstName: 'Ph',
              lastName: name,
              roles: { create: { role: 'pharmacist' } },
              pharmacies: { create: { pharmacyId: pharmacy.id } },
            },
          });
          userIds.push(user.id);
          staff.push({
            pharmacyId: pharmacy.id,
            user: { id: user.id, roles: ['pharmacist'] },
          });
        }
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
            stockAlerts: { create: { medicineId: medicine.id } },
          },
        });
        userIds.push(patient.userId);
        const pharmacies = new PharmaciesService(
          prisma as unknown as PrismaService,
          {} as PasswordService,
        );

        // Holding the alert makes both saves wait on it, then go at once.
        let saves: Promise<unknown>[] = [];
        await prisma.$transaction(
          async (tx) => {
            await tx.$queryRaw`SELECT 1 FROM stock_alerts WHERE medicine_id = ${medicine.id}::uuid FOR UPDATE`;
            saves = staff.map(({ pharmacyId, user }) =>
              pharmacies.setStock(user, pharmacyId, medicine.id, {
                status: 'available',
              }),
            );
            await new Promise((resolve) => setTimeout(resolve, 500));
          },
          { maxWait: 15_000, timeout: 25_000 },
        );
        await Promise.all(saves);
        expect(
          await prisma.notification.count({
            where: { userId: patient.userId, type: 'stock_back' },
          }),
        ).toBe(1);
        expect(
          await prisma.pharmacyStock.count({
            where: { medicineId: medicine.id, status: 'available' },
          }),
        ).toBe(2);
      } finally {
        await prisma.user.deleteMany({ where: { id: { in: userIds } } });
        await prisma.pharmacy.deleteMany({ where: { cityId: city.id } });
        if (medicineId) {
          await prisma.medicine.delete({ where: { id: medicineId } });
        }
        await prisma.city.delete({ where: { id: city.id } });
      }
    });
  },
);
