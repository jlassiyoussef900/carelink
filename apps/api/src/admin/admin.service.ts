import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PasswordService } from '../auth/password.service.js';
import type { AuthUser } from '../common/current-user.js';
import { escapeLike } from '../doctors/doctor-search.js';
import type { Prisma } from '../generated/prisma/client.js';
import { isUniqueError } from '../prisma/errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  PAGE_SIZE,
  type CreateCity,
  type CreateSecretary,
  type CreateSpecialty,
  type DoctorListQuery,
  type UserSearchQuery,
  type UserStatusChange,
  type Verification,
} from './admin.schemas.js';

const userFields = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  status: true,
  createdAt: true,
  roles: { select: { role: true } },
} satisfies Prisma.UserSelect;

const doctorFields = {
  id: true,
  licenseNumber: true,
  verificationStatus: true,
  createdAt: true,
  specialty: { select: { id: true, name: true } },
  city: { select: { id: true, name: true, governorate: true } },
  user: {
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      status: true,
    },
  },
} satisfies Prisma.DoctorProfileSelect;

type UserRow = Prisma.UserGetPayload<{ select: typeof userFields }>;
const toUser = ({ roles, ...user }: UserRow) => ({
  ...user,
  roles: roles.map((row) => row.role),
});

const verificationMessages = {
  verified: {
    type: 'doctor_verified',
    content:
      'Votre profil est vérifié : les patients peuvent maintenant vous trouver et prendre rendez-vous.',
  },
  rejected: {
    type: 'doctor_rejected',
    content:
      'Votre profil n’a pas été vérifié. Vérifiez votre numéro d’inscription, puis contactez l’administration.',
  },
} as const;

type Db = Prisma.TransactionClient;

/**
 * What only an admin can do. Every change writes one audit row, in the same
 * transaction, so a change is never recorded without happening or the reverse.
 */
/** Equal, whatever the capitals. Prisma uses LIKE for this, hence the escape. */
const sameText = (text: string) => ({
  equals: escapeLike(text),
  mode: 'insensitive' as const,
});

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
  ) {}

  listDoctors({ status }: DoctorListQuery) {
    return this.prisma.doctorProfile.findMany({
      where: { verificationStatus: status },
      select: doctorFields,
      // Oldest first: the doctor who waits longest comes first.
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }

  /** Setting the status the doctor already has changes nothing. */
  async setVerification(admin: AuthUser, id: string, { status }: Verification) {
    return this.prisma.$transaction(async (db) => {
      const changed = await db.doctorProfile.updateMany({
        where: { id, verificationStatus: { not: status } },
        data: { verificationStatus: status },
      });
      const doctor = await db.doctorProfile.findUnique({
        where: { id },
        select: doctorFields,
      });
      if (!doctor) throw new NotFoundException('Médecin introuvable');
      if (changed.count > 0) {
        await db.notification.create({
          data: { userId: doctor.user.id, ...verificationMessages[status] },
        });
        await audit(db, admin, `doctor.${status}`, 'doctor_profile', id);
      }
      return doctor;
    });
  }

  async searchUsers(query: UserSearchQuery) {
    const where: Prisma.UserWhereInput = {
      // A child has no account: nothing to manage here.
      email: { not: null },
      ...(query.role && { roles: { some: { role: query.role } } }),
      // Every word must be in the first name, the last name or the email.
      AND: query.q.map((word) => {
        const contains = {
          contains: escapeLike(word),
          mode: 'insensitive' as const,
        };
        return {
          OR: [
            { firstName: contains },
            { lastName: contains },
            { email: contains },
          ],
        };
      }),
    };
    const [total, rows] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: userFields,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (query.page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);
    return {
      items: rows.map(toUser),
      total,
      page: query.page,
      pageSize: PAGE_SIZE,
    };
  }

  /**
   * A suspended user can't log in, and their session stops at the next
   * request. An admin can't suspend themselves, so someone can always undo it.
   */
  async setUserStatus(
    admin: AuthUser,
    id: string,
    { status }: UserStatusChange,
  ) {
    if (id === admin.id && status === 'suspended') {
      throw new ForbiddenException(
        'Vous ne pouvez pas suspendre votre propre compte',
      );
    }
    return this.prisma.$transaction(async (db) => {
      const changed = await db.user.updateMany({
        where: { id, email: { not: null }, status: { not: status } },
        data: { status },
      });
      const user = await db.user.findFirst({
        where: { id, email: { not: null } },
        select: userFields,
      });
      if (!user) throw new NotFoundException('Compte introuvable');
      if (changed.count > 0) {
        const action =
          status === 'suspended' ? 'user.suspended' : 'user.reactivated';
        await audit(db, admin, action, 'user', id);
      }
      return toUser(user);
    });
  }

  /** Nobody can sign up as a secretary: the admin creates the account. */
  async createSecretary(admin: AuthUser, dto: CreateSecretary) {
    const passwordHash = await this.passwords.hash(dto.password);
    try {
      return await this.prisma.$transaction(async (db) => {
        const user = await db.user.create({
          data: {
            email: dto.email,
            passwordHash,
            firstName: dto.firstName,
            lastName: dto.lastName,
            roles: { create: { role: 'secretary' } },
          },
          select: userFields,
        });
        await audit(db, admin, 'secretary.created', 'user', user.id);
        return toUser(user);
      });
    } catch (error) {
      if (isUniqueError(error)) {
        throw new ConflictException('Cet email est déjà utilisé');
      }
      throw error;
    }
  }

  createSpecialty(admin: AuthUser, dto: CreateSpecialty) {
    const duplicate = 'Cette spécialité existe déjà';
    return this.create(duplicate, async (db) => {
      const same = await db.specialty.findFirst({
        where: { name: sameText(dto.name) },
      });
      if (same) throw new ConflictException(duplicate);
      const row = await db.specialty.create({ data: dto });
      await audit(db, admin, 'specialty.created', 'specialty', String(row.id));
      return row;
    });
  }

  createCity(admin: AuthUser, dto: CreateCity) {
    const duplicate = 'Cette ville existe déjà dans ce gouvernorat';
    return this.create(duplicate, async (db) => {
      const same = await db.city.findFirst({
        where: {
          name: sameText(dto.name),
          governorate: sameText(dto.governorate),
        },
      });
      if (same) throw new ConflictException(duplicate);
      const row = await db.city.create({ data: dto });
      await audit(db, admin, 'city.created', 'city', String(row.id));
      return row;
    });
  }

  private async create<T>(duplicate: string, work: (db: Db) => Promise<T>) {
    try {
      return await this.prisma.$transaction(work);
    } catch (error) {
      if (isUniqueError(error)) throw new ConflictException(duplicate);
      throw error;
    }
  }
}

function audit(
  db: Db,
  admin: AuthUser,
  action: string,
  resourceType: string,
  resourceId: string,
) {
  return db.auditLog.create({
    data: { actorId: admin.id, action, resourceType, resourceId },
  });
}
