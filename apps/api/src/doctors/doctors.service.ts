import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SaveDoctorProfile } from './doctors.schemas.js';
import { needsNewReview } from './verification.js';

/** What anyone may see. Never add the licence number, email or phone here. */
const publicFields = {
  id: true,
  bio: true,
  clinicAddress: true,
  specialty: true,
  city: true,
  user: { select: { firstName: true, lastName: true } },
} satisfies Prisma.DoctorProfileSelect;

/** What doctors see of their own profile. */
const ownFields = {
  ...publicFields,
  licenseNumber: true,
  verificationStatus: true,
} satisfies Prisma.DoctorProfileSelect;

/** Puts the name next to the other fields instead of inside `user`. */
function flatten<T extends { user: { firstName: string; lastName: string } }>({
  user,
  ...profile
}: T) {
  return { ...profile, firstName: user.firstName, lastName: user.lastName };
}

@Injectable()
export class DoctorsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Only verified doctors with an active account are public. */
  async getPublicProfile(id: string) {
    const profile = await this.prisma.doctorProfile.findFirst({
      where: { id, verificationStatus: 'verified', user: { status: 'active' } },
      select: publicFields,
    });
    if (!profile) throw new NotFoundException('Doctor not found');
    return flatten(profile);
  }

  async getOwnProfile(userId: string) {
    const profile = await this.prisma.doctorProfile.findUnique({
      where: { userId },
      select: ownFields,
    });
    if (!profile) {
      throw new NotFoundException('You have not filled in your profile yet');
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
          throw new ConflictException('This licence number is already used');
        }
        if (error.code === 'P2003') {
          throw new BadRequestException('Unknown specialty or city');
        }
      }
      throw error;
    }
  }
}
