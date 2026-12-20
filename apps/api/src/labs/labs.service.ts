import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PasswordService } from '../auth/password.service.js';
import type { AuthUser } from '../common/current-user.js';
import { escapeLike, PAGE_SIZE } from '../doctors/doctor-search.js';
import { MAX_DOCUMENTS } from '../documents/documents.service.js';
import { documentType } from '../documents/file-type.js';
import type { Prisma } from '../generated/prisma/client.js';
import { isUniqueError } from '../prisma/errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateLab,
  LabUserInput,
  ResultInput,
  SearchLabs,
  ServicesInput,
} from './labs.schemas.js';

type Db = Prisma.TransactionClient;

const NOT_FOUND = 'Laboratoire introuvable';
const PATIENT_NOT_FOUND = 'Patient introuvable';
/** How many sent results the lab sees in its list. */
const SENT_SHOWN = 50;

const cityFields = { select: { id: true, name: true, governorate: true } };
const serviceFields = {
  select: { id: true, name: true, priceMillimes: true, delayDays: true },
  orderBy: { name: 'asc' as const },
};
const publicFields = {
  id: true,
  name: true,
  address: true,
  phone: true,
  city: cityFields,
  services: serviceFields,
} satisfies Prisma.LabSelect;

/** Prices are kept in millimes; the API speaks dinars. */
const serviceView = (s: {
  id: number;
  name: string;
  priceMillimes: number | null;
  delayDays: number | null;
}) => ({
  id: s.id,
  name: s.name,
  price: s.priceMillimes === null ? null : s.priceMillimes / 1000,
  delayDays: s.delayDays,
});
const labView = <T extends { services: Parameters<typeof serviceView>[0][] }>({
  services,
  ...lab
}: T) => ({ ...lab, services: services.map(serviceView) });

/**
 * Laboratories. Anyone can find one. A lab sends a result only to a patient
 * who allowed it, and never reads it back: the file belongs to the patient.
 */
@Injectable()
export class LabsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
  ) {}

  async search({ q, cityId, page }: SearchLabs) {
    const where: Prisma.LabWhereInput = {
      ...(cityId && { cityId }),
      ...(q && {
        name: { contains: escapeLike(q), mode: 'insensitive' as const },
      }),
    };
    const [total, labs] = await Promise.all([
      this.prisma.lab.count({ where }),
      this.prisma.lab.findMany({
        where,
        select: publicFields,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);
    return { total, page, pageSize: PAGE_SIZE, items: labs.map(labView) };
  }

  async findOne(id: string) {
    const lab = await this.prisma.lab.findUnique({
      where: { id },
      select: publicFields,
    });
    if (!lab) throw new NotFoundException(NOT_FOUND);
    return labView(lab);
  }

  // ---- The lab's own page ----

  /** The labs this account works in. */
  async mine(user: AuthUser) {
    const labs = await this.prisma.lab.findMany({
      where: { staff: { some: { userId: user.id } } },
      select: { id: true, name: true, city: cityFields },
      orderBy: { name: 'asc' },
    });
    return { labs };
  }

  /**
   * One lab, for its staff: services, the patients who allow it now (name
   * and date of birth, to tell them apart; nothing else) and what it sent.
   */
  async manage(user: AuthUser, id: string) {
    await this.assertStaff(this.prisma, user, id);
    const [lab, links, sent] = await Promise.all([
      this.prisma.lab.findUniqueOrThrow({
        where: { id },
        select: publicFields,
      }),
      this.prisma.labPatientLink.findMany({
        where: {
          labId: id,
          withdrawnAt: null,
          patient: { user: { status: 'active' } },
        },
        select: {
          allowedAt: true,
          patient: {
            select: {
              id: true,
              dateOfBirth: true,
              user: { select: { firstName: true, lastName: true } },
            },
          },
        },
        orderBy: { allowedAt: 'desc' },
      }),
      this.prisma.document.findMany({
        where: { labId: id },
        select: {
          id: true,
          title: true,
          documentDate: true,
          createdAt: true,
          patient: {
            select: {
              id: true,
              user: { select: { firstName: true, lastName: true } },
            },
          },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: SENT_SHOWN,
      }),
    ]);
    return {
      ...labView(lab),
      patients: links.map(({ allowedAt, patient }) => ({
        id: patient.id,
        firstName: patient.user.firstName,
        lastName: patient.user.lastName,
        dateOfBirth: patient.dateOfBirth,
        allowedAt,
      })),
      sent: sent.map(({ patient, ...document }) => ({
        ...document,
        patient: {
          id: patient.id,
          firstName: patient.user.firstName,
          lastName: patient.user.lastName,
        },
      })),
    };
  }

  /** Replaces the whole list of services. */
  async setServices(user: AuthUser, id: string, dto: ServicesInput) {
    return this.prisma.$transaction(async (db) => {
      await this.assertStaff(db, user, id, true);
      await db.labService.deleteMany({ where: { labId: id } });
      await db.labService.createMany({
        data: dto.services.map((s) => ({
          labId: id,
          name: s.name,
          priceMillimes: s.price === null ? null : Math.round(s.price * 1000),
          delayDays: s.delayDays,
        })),
      });
      const services = await db.labService.findMany({
        where: { labId: id },
        ...serviceFields,
      });
      return { services: services.map(serviceView) };
    });
  }

  /**
   * Puts a result in the patient's documents. Only to a patient who allows
   * this lab now; anyone else gets the same 404, so the lab learns nothing.
   */
  async sendResult(
    user: AuthUser,
    id: string,
    fields: ResultInput,
    file?: { buffer: Buffer },
  ) {
    const type = file && documentType(file.buffer);
    if (!type) {
      throw new BadRequestException(
        'Envoyez un PDF ou une photo (JPEG, PNG ou WebP)',
      );
    }
    return this.prisma.$transaction(async (db) => {
      await this.assertStaff(db, user, id);
      // Lock the patient first, then check: a withdrawal or an account
      // deletion at the same moment is seen, and two sends can't pass the
      // document limit. An unknown id locks nothing and gets the same 404.
      await db.$queryRaw`SELECT id FROM patient_profiles WHERE id = ${fields.patientId}::uuid FOR UPDATE`;
      const link = await db.labPatientLink.findFirst({
        where: {
          labId: id,
          patientId: fields.patientId,
          withdrawnAt: null,
          patient: { user: { status: 'active' } },
        },
        select: {
          lab: { select: { name: true } },
          patient: { select: { userId: true } },
        },
      });
      if (!link) throw new NotFoundException(PATIENT_NOT_FOUND);
      const count = await db.document.count({
        where: { patientId: fields.patientId },
      });
      if (count >= MAX_DOCUMENTS) {
        throw new ConflictException(
          'Ce patient n’a plus de place pour un document : il doit en supprimer un',
        );
      }
      const document = await db.document.create({
        data: {
          patientId: fields.patientId,
          labId: id,
          title: fields.title,
          category: 'lab_result',
          documentDate: fields.documentDate && new Date(fields.documentDate),
          mimeType: type,
          sizeBytes: file.buffer.length,
          content: { create: { data: new Uint8Array(file.buffer) } },
        },
        select: { id: true, title: true, documentDate: true, createdAt: true },
      });
      await db.notification.create({
        data: {
          userId: link.patient.userId,
          type: 'lab_result',
          content: `${link.lab.name} vous a envoyé un résultat : « ${fields.title} ». Il est dans vos documents.`,
        },
      });
      await audit(db, user, 'lab.result_sent', 'document', document.id);
      return document;
    });
  }

  // ---- The patient ----

  /** The labs the patient allows now. */
  async allowed(user: AuthUser) {
    const patient = await this.patient(this.prisma, user);
    const links = await this.prisma.labPatientLink.findMany({
      where: { patientId: patient.id, withdrawnAt: null },
      select: {
        allowedAt: true,
        lab: { select: { id: true, name: true, city: cityFields } },
      },
      orderBy: { allowedAt: 'desc' },
    });
    return { labs: links.map(({ lab, allowedAt }) => ({ ...lab, allowedAt })) };
  }

  async allow(user: AuthUser, id: string) {
    return this.prisma.$transaction(async (db) => {
      const patient = await this.patient(db, user);
      const lab = await db.lab.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!lab) throw new NotFoundException(NOT_FOUND);
      const existing = await db.labPatientLink.findUnique({
        where: { labId_patientId: { labId: id, patientId: patient.id } },
        select: { withdrawnAt: true },
      });
      if (existing && existing.withdrawnAt === null) return; // already allowed
      await db.labPatientLink.upsert({
        where: { labId_patientId: { labId: id, patientId: patient.id } },
        create: { labId: id, patientId: patient.id },
        update: { allowedAt: new Date(), withdrawnAt: null },
      });
      await audit(db, user, 'lab.allowed', 'lab', id);
    });
  }

  async withdraw(user: AuthUser, id: string) {
    return this.prisma.$transaction(async (db) => {
      const patient = await this.patient(db, user);
      const { count } = await db.labPatientLink.updateMany({
        where: { labId: id, patientId: patient.id, withdrawnAt: null },
        data: { withdrawnAt: new Date() },
      });
      if (count === 0) throw new NotFoundException(NOT_FOUND);
      await audit(db, user, 'lab.withdrawn', 'lab', id);
    });
  }

  // ---- The admin ----

  async create(admin: AuthUser, dto: CreateLab) {
    const passwordHash = await this.passwords.hash(dto.user.password);
    return this.withEmailCheck(() =>
      this.prisma.$transaction(async (db) => {
        const city = await db.city.findUnique({
          where: { id: dto.cityId },
          select: { id: true },
        });
        if (!city) throw new BadRequestException('Ville inconnue');
        const lab = await db.lab.create({
          data: {
            name: dto.name,
            cityId: dto.cityId,
            address: dto.address,
            phone: dto.phone,
          },
          select: { id: true, name: true, address: true, phone: true },
        });
        await audit(db, admin, 'lab.created', 'lab', lab.id);
        const user = await this.newLabUser(
          db,
          admin,
          lab.id,
          dto.user,
          passwordHash,
        );
        return { ...lab, users: [user] };
      }),
    );
  }

  private async newLabUser(
    db: Db,
    admin: AuthUser,
    labId: string,
    dto: LabUserInput,
    passwordHash: string,
  ) {
    const user = await db.user.create({
      data: {
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        roles: { create: { role: 'lab' } },
        labs: { create: { labId } },
      },
      select: { id: true, email: true, firstName: true, lastName: true },
    });
    await audit(db, admin, 'lab_user.created', 'user', user.id);
    return user;
  }

  private async withEmailCheck<T>(work: () => Promise<T>) {
    try {
      return await work();
    } catch (error) {
      if (isUniqueError(error)) {
        throw new ConflictException('Cet email est déjà utilisé');
      }
      throw error;
    }
  }

  private async patient(db: Db, user: AuthUser) {
    const patient = await db.patientProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!patient) throw new NotFoundException('Profil patient introuvable');
    return patient;
  }

  /** 404 unless this account works in the lab. `lock` keeps two saves apart. */
  private async assertStaff(db: Db, user: AuthUser, id: string, lock = false) {
    const rows = lock
      ? await db.$queryRaw<{ lab_id: string }[]>`
          SELECT s.lab_id FROM lab_staff s
          JOIN labs l ON l.id = s.lab_id
          WHERE s.lab_id = ${id}::uuid AND s.user_id = ${user.id}::uuid
          FOR NO KEY UPDATE OF l`
      : await db.labStaff.findMany({
          where: { labId: id, userId: user.id },
          select: { labId: true },
        });
    if (rows.length === 0) throw new NotFoundException(NOT_FOUND);
  }
}

function audit(
  db: Db,
  actor: AuthUser,
  action: string,
  resourceType: string,
  resourceId: string,
) {
  return db.auditLog.create({
    data: { actorId: actor.id, action, resourceType, resourceId },
  });
}
