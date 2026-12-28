import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { AvailabilityService } from '../availability/availability.service.js';
import { startOfTunisDay, tunisDate } from '../availability/tunis-time.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SaveDoctorProfile } from './doctors.schemas.js';
import { needsNewReview } from './verification.js';
import {
  buildSearchWhere,
  PAGE_SIZE,
  type SearchDoctorsQuery,
} from './doctor-search.js';

/** What anyone may see. Never add the licence number, email or phone here. */
const publicFields = {
  id: true,
  bio: true,
  clinicAddress: true,
  languages: true,
  consultationTypes: true,
  specialty: true,
  city: true,
  user: { select: { firstName: true, lastName: true, photoId: true } },
} satisfies Prisma.DoctorProfileSelect;

/** By name; id last, so pages don't overlap when two doctors share a name. */
const byName = [
  { user: { lastName: 'asc' } },
  { user: { firstName: 'asc' } },
  { id: 'asc' },
] satisfies Prisma.DoctorProfileOrderByWithRelationInput[];

/** What doctors see of their own profile. */
const ownFields = {
  ...publicFields,
  licenseNumber: true,
  verificationStatus: true,
} satisfies Prisma.DoctorProfileSelect;

/** Puts the name next to the other fields instead of inside `user`. */
function flatten<
  T extends {
    user: { firstName: string; lastName: string; photoId: string | null };
  },
>({ user, ...profile }: T) {
  return { ...profile, ...user };
}

/**
 * Prisma reads the profile first, then its account, specialty and city. If the
 * doctor is deleted in between, these are null, whatever the types say.
 */
function isComplete(profile: {
  user: unknown;
  specialty: unknown;
  city: unknown;
}) {
  return Boolean(profile.user && profile.specialty && profile.city);
}

@Injectable()
export class DoctorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly availability: AvailabilityService,
  ) {}

  /** Only verified doctors with an active account are public. */
  async getPublicProfile(id: string) {
    const profile = await this.prisma.doctorProfile.findFirst({
      where: { id, verificationStatus: 'verified', user: { status: 'active' } },
      select: {
        ...publicFields,
        clinics: {
          where: { acceptedAt: { not: null } },
          select: { clinic: { select: { id: true, name: true } } },
        },
      },
    });
    if (!profile || !isComplete(profile)) {
      throw new NotFoundException('Médecin introuvable');
    }
    const { clinics, ...doctor } = profile;
    // One at most (a rule of the database).
    return { ...flatten(doctor), clinic: clinics.at(0)?.clinic ?? null };
  }

  /** Verified, active doctors matching the filters, PAGE_SIZE per page. */
  async searchDoctors(query: SearchDoctorsQuery) {
    const { total, profiles, nextSlots } =
      query.within || query.sort === 'nextSlot'
        ? await this.pageBySlot(query)
        : await this.pageByName(query);
    return {
      items: profiles.filter(isComplete).map((profile) => ({
        ...flatten(profile),
        nextSlot: nextSlots.get(profile.id) ?? null,
      })),
      total,
      page: query.page,
      pageSize: PAGE_SIZE,
    };
  }

  private async pageByName(query: SearchDoctorsQuery) {
    const where = buildSearchWhere(query);
    const [total, profiles] = await Promise.all([
      this.prisma.doctorProfile.count({ where }),
      this.prisma.doctorProfile.findMany({
        where,
        select: publicFields,
        orderBy: byName,
        skip: (query.page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);
    const nextSlots = await this.availability.nextFreeSlots(
      profiles.map(({ id }) => id),
    );
    return { total, profiles, nextSlots };
  }

  /**
   * Free slots are calculated, not stored, so the database can't filter or sort
   * by them: every matching doctor is calculated first. Fine for hundreds of
   * doctors; with many more, the next slot should be stored.
   */
  private async pageBySlot(query: SearchDoctorsQuery) {
    const where = buildSearchWhere(query);
    const now = new Date();
    const matches = await this.prisma.doctorProfile.findMany({
      where,
      select: { id: true },
      orderBy: byName,
    });
    const nextSlots = await this.availability.nextFreeSlots(
      matches.map(({ id }) => id),
      now,
    );
    const time = (id: string) => nextSlots.get(id)?.getTime() ?? Infinity;
    let ids = matches.map(({ id }) => id);
    if (query.within) {
      const end = startOfTunisDay(tunisDate(now), query.within).getTime();
      ids = ids.filter((id) => time(id) < end);
    }
    if (query.sort === 'nextSlot') {
      // Doctors free at the same time, or not free at all, stay in name order.
      ids.sort((a, b) => (time(a) === time(b) ? 0 : time(a) - time(b)));
    }
    const start = (query.page - 1) * PAGE_SIZE;
    const pageIds = ids.slice(start, start + PAGE_SIZE);
    const found = await this.prisma.doctorProfile.findMany({
      where: { ...where, id: { in: pageIds } },
      select: publicFields,
    });
    const profiles = found.toSorted(
      (a, b) => pageIds.indexOf(a.id) - pageIds.indexOf(b.id),
    );
    return { total: ids.length, profiles, nextSlots };
  }

  async getOwnProfile(userId: string) {
    const profile = await this.prisma.doctorProfile.findUnique({
      where: { userId },
      select: ownFields,
    });
    if (!profile) {
      throw new NotFoundException('Vous n’avez pas encore rempli votre profil');
    }
    return flatten(profile);
  }

  /** Creates the profile the first time, then replaces it. */
  async saveOwnProfile(userId: string, data: SaveDoctorProfile) {
    const current = await this.prisma.doctorProfile.findUnique({
      where: { userId },
    });
    try {
      const saved = current
        ? await this.prisma.doctorProfile.update({
            where: { userId },
            data: {
              ...data,
              ...(needsNewReview(current, data) && {
                verificationStatus: 'pending',
              }),
            },
            select: ownFields,
          })
        : await this.prisma.doctorProfile.create({
            data: { ...data, userId },
            select: ownFields,
          });
      return flatten(saved);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException(
            'Ce numéro d’inscription est déjà utilisé',
          );
        }
        if (error.code === 'P2003') {
          throw new BadRequestException('Spécialité ou ville inconnue');
        }
      }
      throw error;
    }
  }
}
