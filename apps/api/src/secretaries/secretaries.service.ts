import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

const secretaryFields = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
} as const;

/** Who works for whom. Only the doctor decides who sees their appointments. */
@Injectable()
export class SecretariesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(doctorUserId: string) {
    const links = await this.prisma.doctorSecretary.findMany({
      where: { doctor: { userId: doctorUserId } },
      select: { secretary: { select: secretaryFields } },
      orderBy: { createdAt: 'asc' },
    });
    return links.map((link) => link.secretary);
  }

  /** Adding the same person twice changes nothing. */
  async add(doctorUserId: string, email: string) {
    const doctor = await this.prisma.doctorProfile.findUnique({
      where: { userId: doctorUserId },
      select: { id: true },
    });
    if (!doctor) throw new NotFoundException('Remplissez d’abord votre profil');

    const secretary = await this.prisma.user.findFirst({
      where: {
        email,
        status: 'active',
        roles: { some: { role: 'secretary' } },
      },
      select: secretaryFields,
    });
    // Same answer for an unknown email and for an account that isn't a
    // secretary, so this can't be used to look up patients.
    if (!secretary) {
      throw new NotFoundException('Aucun compte secrétaire avec cet e-mail');
    }

    const link = { doctorId: doctor.id, secretaryId: secretary.id };
    await this.prisma.doctorSecretary.upsert({
      where: { doctorId_secretaryId: link },
      create: link,
      update: {},
    });
    return secretary;
  }

  async remove(doctorUserId: string, secretaryId: string) {
    await this.prisma.doctorSecretary.deleteMany({
      where: { secretaryId, doctor: { userId: doctorUserId } },
    });
  }

  async listDoctors(secretaryId: string) {
    const links = await this.prisma.doctorSecretary.findMany({
      where: { secretaryId },
      select: {
        doctor: {
          select: {
            id: true,
            specialty: true,
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    return links.map(({ doctor: { user, ...doctor } }) => ({
      ...doctor,
      ...user,
    }));
  }
}
