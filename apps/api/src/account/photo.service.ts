import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { cleanJpeg } from './clean-jpeg.js';

// Neon can need a few seconds to wake up.
const TX = { maxWait: 10_000, timeout: 10_000 };

@Injectable()
export class PhotoService {
  constructor(private readonly prisma: PrismaService) {}

  save(userId: string, file?: { buffer: Buffer }) {
    // Phones write the place in their photos, and a doctor's photo is public.
    const photo = file && cleanJpeg(file.buffer);
    if (!photo) throw new BadRequestException('Envoyez une photo JPEG');
    const data = new Uint8Array(photo);
    return this.prisma.$transaction(async (tx) => {
      await this.drop(tx, userId);
      return tx.user.update({
        where: { id: userId },
        data: { photo: { create: { mimeType: 'image/jpeg', data } } },
        select: { photoId: true },
      });
    }, TX);
  }

  async remove(userId: string) {
    await this.prisma.$transaction((tx) => this.drop(tx, userId), TX);
  }

  ownPhoto(userId: string) {
    return this.find({ id: userId });
  }

  /** Public, but only as long as the doctor is. */
  doctorPhoto(doctorId: string) {
    return this.find({
      status: 'active',
      doctorProfile: { id: doctorId, verificationStatus: 'verified' },
    });
  }

  private async find(user: Prisma.UserWhereInput) {
    const photo = await this.prisma.photo.findFirst({ where: { user } });
    if (!photo) throw new NotFoundException('Photo introuvable');
    return photo;
  }

  /** Locks the user first, so two uploads at once can't leave a photo behind. */
  private async drop(tx: Prisma.TransactionClient, userId: string) {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
    await tx.photo.deleteMany({ where: { user: { id: userId } } });
  }
}
