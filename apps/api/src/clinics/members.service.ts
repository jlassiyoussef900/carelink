import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../common/current-user.js';
import { isUniqueError } from '../prisma/errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  audit,
  CLINIC_NOT_FOUND,
  lockAsStaff,
  publicDoctor,
  type Db,
} from './clinic-access.js';
import type { InviteInput } from './clinics.schemas.js';

const DOCTOR_NOT_FOUND = 'Médecin introuvable';

/**
 * Which doctors belong to a clinic. The clinic invites; the doctor accepts,
 * and may leave at any time. Belonging opens no appointment and no record.
 */
@Injectable()
export class ClinicMembersService {
  constructor(private readonly prisma: PrismaService) {}

  // ---- The clinic ----

  async invite(user: AuthUser, clinicId: string, dto: InviteInput) {
    try {
      await this.prisma.$transaction(async (db) => {
        const clinic = await lockAsStaff(db, user, clinicId);
        const doctor = await db.doctorProfile.findFirst({
          where: { id: dto.doctorId, ...publicDoctor },
          select: { userId: true },
        });
        if (!doctor) throw new NotFoundException(DOCTOR_NOT_FOUND);
        await this.assertDepartment(db, clinicId, dto.departmentId);
        await db.clinicDoctor.create({ data: { clinicId, ...dto } });
        await db.notification.create({
          data: {
            userId: doctor.userId,
            type: 'clinic_invitation',
            content: `${clinic.name} vous invite à rejoindre ses médecins.`,
          },
        });
        await audit(db, user, 'clinic_doctor.invited', clinicId);
      });
    } catch (error) {
      if (isUniqueError(error)) {
        throw new ConflictException('Ce médecin est déjà dans votre liste');
      }
      throw error;
    }
  }

  async place(
    user: AuthUser,
    clinicId: string,
    doctorId: string,
    departmentId: number | null,
  ) {
    await this.prisma.$transaction(async (db) => {
      await lockAsStaff(db, user, clinicId);
      await this.assertDepartment(db, clinicId, departmentId);
      const { count } = await db.clinicDoctor.updateMany({
        where: { clinicId, doctorId },
        data: { departmentId },
      });
      if (count === 0) throw new NotFoundException(DOCTOR_NOT_FOUND);
      await audit(db, user, 'clinic_doctor.moved', clinicId);
    });
  }

  /** Removes a member (who is told), or withdraws an invitation. */
  async remove(user: AuthUser, clinicId: string, doctorId: string) {
    await this.prisma.$transaction(async (db) => {
      const clinic = await lockAsStaff(db, user, clinicId);
      const link = await this.deleteLink(db, clinicId, doctorId);
      if (!link) throw new NotFoundException(DOCTOR_NOT_FOUND);
      if (link.accepted) {
        const doctor = await db.doctorProfile.findUniqueOrThrow({
          where: { id: doctorId },
          select: { userId: true },
        });
        await db.notification.create({
          data: {
            userId: doctor.userId,
            type: 'clinic_update',
            content: `${clinic.name} vous a retiré de ses médecins. Vos rendez-vous ne changent pas.`,
          },
        });
      }
      await audit(
        db,
        user,
        link.accepted ? 'clinic_doctor.removed' : 'clinic_doctor.withdrawn',
        clinicId,
      );
    });
  }

  // ---- The doctor ----

  async ownClinics(user: AuthUser) {
    const doctor = await this.doctor(this.prisma, user);
    const links = await this.prisma.clinicDoctor.findMany({
      where: { doctorId: doctor.id },
      select: {
        invitedAt: true,
        acceptedAt: true,
        department: { select: { name: true } },
        clinic: {
          select: {
            id: true,
            name: true,
            kind: true,
            address: true,
            city: { select: { name: true } },
          },
        },
      },
      orderBy: [{ invitedAt: 'desc' }, { clinicId: 'asc' }],
    });
    const view = ({ clinic, department, ...link }: (typeof links)[number]) => ({
      ...clinic,
      department: department?.name ?? null,
      ...link,
    });
    const current = links.find(({ acceptedAt }) => acceptedAt);
    return {
      current: current ? view(current) : null,
      invitations: links.filter(({ acceptedAt }) => !acceptedAt).map(view),
    };
  }

  /** The database keeps one accepted clinic per doctor: the second is a 409. */
  async accept(user: AuthUser, clinicId: string) {
    try {
      await this.prisma.$transaction(async (db) => {
        const doctor = await this.doctor(db, user);
        const { count } = await db.clinicDoctor.updateMany({
          where: { clinicId, doctorId: doctor.id, acceptedAt: null },
          data: { acceptedAt: new Date() },
        });
        if (count === 0) {
          throw new NotFoundException('Cette invitation n’existe plus');
        }
        await this.tellStaff(
          db,
          clinicId,
          `${doctor.name} a accepté votre invitation.`,
        );
        await audit(db, user, 'clinic_doctor.accepted', clinicId);
      });
    } catch (error) {
      if (isUniqueError(error)) {
        throw new ConflictException(
          'Vous exercez déjà dans une clinique. Quittez-la avant d’en rejoindre une autre',
        );
      }
      throw error;
    }
  }

  /** Refuses an invitation, or leaves the clinic. */
  async leave(user: AuthUser, clinicId: string) {
    await this.prisma.$transaction(async (db) => {
      const doctor = await this.doctor(db, user);
      const link = await this.deleteLink(db, clinicId, doctor.id);
      if (!link) throw new NotFoundException(CLINIC_NOT_FOUND);
      await this.tellStaff(
        db,
        clinicId,
        link.accepted
          ? `${doctor.name} a quitté vos médecins.`
          : `${doctor.name} a refusé votre invitation.`,
      );
      await audit(
        db,
        user,
        link.accepted ? 'clinic_doctor.left' : 'clinic_doctor.refused',
        clinicId,
      );
    });
  }

  // ---- Shared ----

  private async doctor(db: Db, user: AuthUser) {
    const doctor = await db.doctorProfile.findUnique({
      where: { userId: user.id },
      select: {
        id: true,
        user: { select: { firstName: true, lastName: true } },
      },
    });
    if (!doctor) {
      throw new NotFoundException('Vous n’avez pas encore rempli votre profil');
    }
    const { firstName, lastName } = doctor.user;
    return { id: doctor.id, name: `Dr ${firstName} ${lastName}` };
  }

  /** Deletes and reads in one step, so an answer at that moment is not missed. */
  private async deleteLink(db: Db, clinicId: string, doctorId: string) {
    const rows = await db.$queryRaw<{ accepted: boolean }[]>`
      DELETE FROM clinic_doctors
      WHERE clinic_id = ${clinicId}::uuid AND doctor_id = ${doctorId}::uuid
      RETURNING accepted_at IS NOT NULL AS accepted`;
    return rows.at(0);
  }

  private async assertDepartment(
    db: Db,
    clinicId: string,
    departmentId: number | null,
  ) {
    if (departmentId === null) return;
    const department = await db.clinicDepartment.findFirst({
      where: { id: departmentId, clinicId },
      select: { id: true },
    });
    if (!department) throw new NotFoundException('Service introuvable');
  }

  private async tellStaff(db: Db, clinicId: string, content: string) {
    const staff = await db.clinicStaff.findMany({
      where: { clinicId },
      select: { userId: true },
    });
    await db.notification.createMany({
      data: staff.map(({ userId }) => ({
        userId,
        type: 'clinic_update' as const,
        content,
      })),
    });
  }
}
