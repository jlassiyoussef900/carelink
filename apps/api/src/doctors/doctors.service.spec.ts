import { NotFoundException } from '@nestjs/common';
import type { AvailabilityService } from '../availability/availability.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { DoctorsService } from './doctors.service.js';

const noSlots = {
  nextFreeSlots: async () => new Map(),
} as unknown as AvailabilityService;

const doctor = (id: string, missing: object = {}) => ({
  id,
  bio: null,
  clinicAddress: null,
  specialty: { id: 1, name: 'Cardiologie', nameAr: null },
  city: { id: 1, name: 'Tunis', nameAr: null, governorate: 'Tunis' },
  user: { firstName: 'Amira', lastName: id },
  ...missing,
});

/**
 * Prisma reads the profile first, then its account, specialty and city. A
 * doctor deleted in between has a profile but none of these.
 */
describe('a doctor deleted during the request', () => {
  it.each(['user', 'specialty', 'city'])(
    'is left out of the search when the %s is gone',
    async (part) => {
      const service = new DoctorsService(
        {
          doctorProfile: {
            count: async () => 2,
            findMany: async () => [
              doctor('kept'),
              doctor('gone', { [part]: null }),
            ],
          },
        } as unknown as PrismaService,
        noSlots,
      );
      const { items } = await service.searchDoctors({ page: 1, q: [] });
      expect(items.map((item) => item.id)).toEqual(['kept']);
    },
  );

  it('has no public profile any more', async () => {
    const service = new DoctorsService(
      {
        doctorProfile: {
          findFirst: async () => doctor('gone', { user: null }),
        },
      } as unknown as PrismaService,
      noSlots,
    );
    await expect(service.getPublicProfile('gone')).rejects.toThrow(
      NotFoundException,
    );
  });
});
