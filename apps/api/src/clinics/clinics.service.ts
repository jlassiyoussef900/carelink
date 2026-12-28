import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PasswordService } from '../auth/password.service.js';
import {
  startOfTunisDay,
  tunisDate,
  tunisWeekday,
} from '../availability/tunis-time.js';
import type { AuthUser } from '../common/current-user.js';
import { escapeLike, PAGE_SIZE } from '../doctors/doctor-search.js';
import type { Prisma } from '../generated/prisma/client.js';
import { isUniqueError } from '../prisma/errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  assertStaff,
  audit,
  CLINIC_NOT_FOUND,
  lockAsStaff,
  publicDoctor,
} from './clinic-access.js';
import type {
  ClinicProfile,
  CreateClinic,
  DepartmentInput,
  SearchClinics,
} from './clinics.schemas.js';

const MAX_DEPARTMENTS = 40;
const DEPARTMENT_NOT_FOUND = 'Service introuvable';

const cityFields = { select: { id: true, name: true, governorate: true } };
const departmentFields = { id: true, name: true, services: true };
const publicFields = {
  id: true,
  name: true,
  kind: true,
  address: true,
  phone: true,
  presentation: true,
  city: cityFields,
  departments: { select: departmentFields, orderBy: { name: 'asc' } },
} satisfies Prisma.ClinicSelect;

const doctorFields = {
  id: true,
  specialty: { select: { id: true, name: true } },
  user: { select: { firstName: true, lastName: true, photoId: true } },
} satisfies Prisma.DoctorProfileSelect;
const byName = [
  { doctor: { user: { lastName: 'asc' } } },
  { doctor: { user: { firstName: 'asc' } } },
  { doctorId: 'asc' },
] satisfies Prisma.ClinicDoctorOrderByWithRelationInput[];

/** The clinics: public pages, and what their own account keeps up to date. */
@Injectable()
export class ClinicsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
  ) {}

  async search({ q, cityId, page }: SearchClinics) {
    const where: Prisma.ClinicWhereInput = {
      ...(cityId && { cityId }),
      ...(q && {
        name: { contains: escapeLike(q), mode: 'insensitive' as const },
      }),
    };
    const [total, items] = await Promise.all([
      this.prisma.clinic.count({ where }),
      this.prisma.clinic.findMany({
        where,
        select: publicFields,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);
    return { total, page, pageSize: PAGE_SIZE, items };
  }

  /** Only doctors who accepted, and are verified and active now. */
  async findOne(id: string) {
    const clinic = await this.prisma.clinic.findUnique({
      where: { id },
      select: {
        ...publicFields,
        doctors: {
          where: { acceptedAt: { not: null }, doctor: publicDoctor },
          select: { departmentId: true, doctor: { select: doctorFields } },
          orderBy: byName,
        },
      },
    });
    if (!clinic) throw new NotFoundException(CLINIC_NOT_FOUND);
    return {
      ...clinic,
      doctors: clinic.doctors
        // A doctor deleted between Prisma's two queries is null here.
        .filter(({ doctor }) => doctor?.user)
        .map(({ departmentId, doctor: { user, ...doctor } }) => ({
          ...doctor,
          ...user,
          departmentId,
        })),
    };
  }

  // ---- The clinic's own page ----

  /** The clinics this account works for. */
  async mine(user: AuthUser) {
    const clinics = await this.prisma.clinic.findMany({
      where: { staff: { some: { userId: user.id } } },
      select: { id: true, name: true, city: cityFields },
      orderBy: { name: 'asc' },
    });
    return { clinics };
  }

  async manage(user: AuthUser, id: string) {
    await assertStaff(this.prisma, user, id);
    const clinic = await this.prisma.clinic.findUniqueOrThrow({
      where: { id },
      select: {
        ...publicFields,
        doctors: {
          select: {
            departmentId: true,
            invitedAt: true,
            acceptedAt: true,
            doctor: {
              select: {
                ...doctorFields,
                verificationStatus: true,
                user: {
                  select: { ...doctorFields.user.select, status: true },
                },
              },
            },
          },
          orderBy: byName,
        },
      },
    });
    return {
      ...clinic,
      doctors: clinic.doctors
        .filter(({ doctor }) => doctor?.user)
        .map(({ doctor, ...link }) => ({
          id: doctor.id,
          firstName: doctor.user.firstName,
          lastName: doctor.user.lastName,
          photoId: doctor.user.photoId,
          specialty: doctor.specialty,
          ...link,
          /** False: suspended or no longer verified, so not on the page. */
          visible:
            doctor.verificationStatus === 'verified' &&
            doctor.user.status === 'active',
        })),
    };
  }

  /**
   * This week (Monday to Sunday in Tunis), per department. Totals only: no
   * patient, time or doctor. An appointment counts only if it starts after its
   * doctor joined, and only while that doctor belongs to the clinic.
   */
  async totals(user: AuthUser, id: string, now = new Date()) {
    await assertStaff(this.prisma, user, id);
    const today = tunisDate(now);
    const monday = 1 - tunisWeekday(startOfTunisDay(today));
    const start = startOfTunisDay(today, monday);
    const end = startOfTunisDay(today, monday + 7);
    const [departments, withoutDepartment, rows] = await Promise.all([
      this.prisma.clinicDepartment.findMany({
        where: { clinicId: id },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.clinicDoctor.count({
        where: { clinicId: id, departmentId: null, acceptedAt: { not: null } },
      }),
      this.prisma.$queryRaw<
        {
          departmentId: number | null;
          confirmed: number;
          completed: number;
          cancelled: number;
          missed: number;
        }[]
      >`
        SELECT m.department_id AS "departmentId",
          (count(*) FILTER (WHERE a.status IN ('confirmed', 'checked_in', 'in_progress')))::int AS confirmed,
          (count(*) FILTER (WHERE a.status = 'completed'))::int AS completed,
          (count(*) FILTER (WHERE a.status = 'cancelled'))::int AS cancelled,
          (count(*) FILTER (WHERE a.status = 'no_show'))::int AS missed
        FROM clinic_doctors m
        JOIN appointments a ON a.doctor_id = m.doctor_id
          AND a.starts_at >= m.accepted_at
        WHERE m.clinic_id = ${id}::uuid
          AND a.starts_at >= ${start} AND a.starts_at < ${end}
        GROUP BY m.department_id`,
    ]);
    const groups: { id: number | null; name: string | null }[] = [
      ...departments,
      ...(withoutDepartment > 0 ? [{ id: null, name: null }] : []),
    ];
    return {
      from: tunisDate(start),
      to: tunisDate(startOfTunisDay(today, monday + 6)),
      departments: groups.map((group) => {
        const row = rows.find(({ departmentId }) => departmentId === group.id);
        return {
          ...group,
          confirmed: row?.confirmed ?? 0,
          completed: row?.completed ?? 0,
          cancelled: row?.cancelled ?? 0,
          missed: row?.missed ?? 0,
        };
      }),
    };
  }

  async saveProfile(user: AuthUser, id: string, dto: ClinicProfile) {
    return this.prisma.$transaction(async (db) => {
      await lockAsStaff(db, user, id);
      const saved = await db.clinic.update({
        where: { id },
        data: dto,
        select: { address: true, phone: true, presentation: true },
      });
      await audit(db, user, 'clinic.updated', id);
      return saved;
    });
  }

  async addDepartment(user: AuthUser, id: string, dto: DepartmentInput) {
    return this.uniqueName(() =>
      this.prisma.$transaction(async (db) => {
        await lockAsStaff(db, user, id);
        const count = await db.clinicDepartment.count({
          where: { clinicId: id },
        });
        if (count >= MAX_DEPARTMENTS) {
          throw new ConflictException(`${MAX_DEPARTMENTS} services au maximum`);
        }
        const department = await db.clinicDepartment.create({
          data: { ...dto, clinicId: id },
          select: departmentFields,
        });
        await audit(db, user, 'clinic_department.created', id);
        return department;
      }),
    );
  }

  async saveDepartment(
    user: AuthUser,
    id: string,
    departmentId: number,
    dto: DepartmentInput,
  ) {
    return this.uniqueName(() =>
      this.prisma.$transaction(async (db) => {
        await lockAsStaff(db, user, id);
        const { count } = await db.clinicDepartment.updateMany({
          where: { id: departmentId, clinicId: id },
          data: dto,
        });
        if (count === 0) throw new NotFoundException(DEPARTMENT_NOT_FOUND);
        await audit(db, user, 'clinic_department.updated', id);
        return { id: departmentId, ...dto };
      }),
    );
  }

  /** Its doctors stay in the clinic, without a department. */
  async deleteDepartment(user: AuthUser, id: string, departmentId: number) {
    await this.prisma.$transaction(async (db) => {
      await lockAsStaff(db, user, id);
      const { count } = await db.clinicDepartment.deleteMany({
        where: { id: departmentId, clinicId: id },
      });
      if (count === 0) throw new NotFoundException(DEPARTMENT_NOT_FOUND);
      await audit(db, user, 'clinic_department.deleted', id);
    });
  }

  // ---- The admin ----

  async create(admin: AuthUser, { user: account, ...dto }: CreateClinic) {
    const passwordHash = await this.passwords.hash(account.password);
    try {
      return await this.prisma.$transaction(async (db) => {
        const city = await db.city.findUnique({
          where: { id: dto.cityId },
          select: { id: true },
        });
        if (!city) throw new BadRequestException('Ville inconnue');
        const clinic = await db.clinic.create({
          data: dto,
          select: { id: true, name: true, kind: true },
        });
        const user = await db.user.create({
          data: {
            email: account.email,
            passwordHash,
            firstName: account.firstName,
            lastName: account.lastName,
            roles: { create: { role: 'clinic' } },
            clinics: { create: { clinicId: clinic.id } },
          },
          select: { id: true, email: true, firstName: true, lastName: true },
        });
        await audit(db, admin, 'clinic.created', clinic.id);
        await audit(db, admin, 'clinic_user.created', user.id, 'user');
        return { ...clinic, users: [user] };
      });
    } catch (error) {
      if (isUniqueError(error)) {
        throw new ConflictException('Cet email est déjà utilisé');
      }
      throw error;
    }
  }

  private async uniqueName<T>(work: () => Promise<T>) {
    try {
      return await work();
    } catch (error) {
      if (isUniqueError(error)) {
        throw new ConflictException('Un service a déjà ce nom');
      }
      throw error;
    }
  }
}
