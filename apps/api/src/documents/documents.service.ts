import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../common/current-user.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { DocumentReader } from './document-reader.js';
import { documentType } from './file-type.js';
import type { Update, Upload } from './documents.schemas.js';

/** At most this many documents per patient (they are kept in the database). */
export const MAX_DOCUMENTS = 50;
const NOT_FOUND = 'Document introuvable';

const doctorName = {
  select: {
    id: true,
    user: { select: { firstName: true, lastName: true } },
  },
};
const listFields = {
  id: true,
  title: true,
  category: true,
  documentDate: true,
  mimeType: true,
  sizeBytes: true,
  aiText: true,
  aiReadAt: true,
  textCheckedAt: true,
  createdAt: true,
  /** Set when a laboratory sent it. */
  lab: { select: { id: true, name: true } },
} satisfies Prisma.DocumentSelect;

/** Doctors are shown by name only. */
const doctorView = (doctor: {
  id: string;
  user: { firstName: string; lastName: string };
}) => ({
  id: doctor.id,
  firstName: doctor.user.firstName,
  lastName: doctor.user.lastName,
});

/**
 * A patient's documents. Only the patient sees them, and the doctors they
 * share one with, while the share lasts. Every time a doctor opens one, it
 * is written in the audit log.
 */
@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reader: DocumentReader,
  ) {}

  async upload(user: AuthUser, fields: Upload, file?: { buffer: Buffer }) {
    const type = file && documentType(file.buffer);
    if (!type) {
      throw new BadRequestException(
        'Envoyez un PDF ou une photo (JPEG, PNG ou WebP)',
      );
    }
    return this.prisma.$transaction(async (tx) => {
      const patient = await this.patient(tx, user, true);
      const count = await tx.document.count({
        where: { patientId: patient.id },
      });
      if (count >= MAX_DOCUMENTS) {
        throw new BadRequestException(
          `Vous avez déjà ${MAX_DOCUMENTS} documents : supprimez-en un d’abord`,
        );
      }
      const document = await tx.document.create({
        data: {
          patientId: patient.id,
          title: fields.title,
          category: fields.category,
          documentDate: fields.documentDate && new Date(fields.documentDate),
          mimeType: type,
          sizeBytes: file.buffer.length,
          content: { create: { data: new Uint8Array(file.buffer) } },
        },
        select: { ...listFields, shares: this.activeShares() },
      });
      return this.view(document);
    });
  }

  async list(user: AuthUser) {
    const patient = await this.patient(this.prisma, user);
    const [documents, doctors] = await Promise.all([
      this.prisma.document.findMany({
        where: { patientId: patient.id },
        select: { ...listFields, shares: this.activeShares() },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
      this.doctorsSeen(patient.id),
    ]);
    return { documents: documents.map((d) => this.view(d)), doctors };
  }

  /** The bytes, for the patient who owns the document. */
  async file(user: AuthUser, id: string) {
    const document = await this.prisma.document.findFirst({
      where: { id, patient: { userId: user.id } },
      select: { mimeType: true, content: { select: { data: true } } },
    });
    if (!document?.content) throw new NotFoundException(NOT_FOUND);
    return { type: document.mimeType, data: document.content.data };
  }

  async update(user: AuthUser, id: string, changes: Update) {
    const { checkedText, documentDate, ...rest } = changes;
    const owned = await this.own(user, id);
    if (checkedText !== undefined && owned.aiReadAt === null) {
      throw new BadRequestException('Ce document n’a pas de texte lu par l’IA');
    }
    if (
      owned.labId !== null &&
      rest.category !== undefined &&
      rest.category !== 'lab_result'
    ) {
      throw new BadRequestException(
        'Un résultat envoyé par un laboratoire reste dans la catégorie « Analyse »',
      );
    }
    const updated = await this.prisma.document.update({
      where: { id },
      data: {
        ...rest,
        ...(documentDate !== undefined && {
          documentDate: documentDate && new Date(documentDate),
        }),
        ...(checkedText !== undefined && {
          aiText: checkedText.trim(),
          textCheckedAt: new Date(),
        }),
      },
      select: { ...listFields, shares: this.activeShares() },
    });
    return this.view(updated);
  }

  async remove(user: AuthUser, id: string) {
    await this.own(user, id);
    await this.prisma.document.delete({ where: { id } });
  }

  /** Asks the AI to read the text. It is shown as "à vérifier" until checked. */
  async readText(user: AuthUser, id: string) {
    const document = await this.prisma.document.findFirst({
      where: { id, patient: { userId: user.id } },
      select: { mimeType: true, content: { select: { data: true } } },
    });
    if (!document?.content) throw new NotFoundException(NOT_FOUND);
    const type = documentType(Buffer.from(document.content.data));
    if (!type) throw new BadRequestException('Ce fichier ne peut pas être lu');
    const text = await this.reader.read(
      Buffer.from(document.content.data),
      type,
    );
    const updated = await this.prisma.document.update({
      where: { id },
      data: { aiText: text, aiReadAt: new Date(), textCheckedAt: null },
      select: { ...listFields, shares: this.activeShares() },
    });
    return this.view(updated);
  }

  /** Shares with a doctor the patient has had an appointment with. */
  async share(user: AuthUser, id: string, doctorId: string) {
    const owned = await this.own(user, id);
    const seen = await this.doctorsSeen(owned.patientId);
    if (!seen.some((doctor) => doctor.id === doctorId)) {
      throw new ForbiddenException(
        'Vous pouvez partager seulement avec un médecin chez qui vous avez eu rendez-vous',
      );
    }
    await this.prisma.documentShare.upsert({
      where: { documentId_doctorId: { documentId: id, doctorId } },
      create: { documentId: id, doctorId },
      update: { sharedAt: new Date(), revokedAt: null },
    });
    return this.one(id);
  }

  async unshare(user: AuthUser, id: string, doctorId: string) {
    await this.own(user, id);
    await this.prisma.documentShare.updateMany({
      where: { documentId: id, doctorId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return this.one(id);
  }

  /** What a doctor sees: the documents shared with them now. */
  async sharedWithDoctor(user: AuthUser) {
    const doctor = await this.doctor(user);
    const shares = await this.prisma.documentShare.findMany({
      where: { doctorId: doctor.id, revokedAt: null },
      select: {
        sharedAt: true,
        document: {
          select: {
            ...listFields,
            patient: {
              select: { user: { select: { firstName: true, lastName: true } } },
            },
          },
        },
      },
      orderBy: { sharedAt: 'desc' },
    });
    return shares.map(({ sharedAt, document: { patient, ...document } }) => ({
      ...document,
      sharedAt,
      patient: patient.user,
    }));
  }

  /** The bytes, for a doctor with an open share. Written in the audit log. */
  async fileForDoctor(user: AuthUser, id: string) {
    const doctor = await this.doctor(user);
    return this.prisma.$transaction(async (tx) => {
      const share = await tx.documentShare.findFirst({
        where: { documentId: id, doctorId: doctor.id, revokedAt: null },
        select: {
          document: {
            select: { mimeType: true, content: { select: { data: true } } },
          },
        },
      });
      if (!share?.document.content) throw new NotFoundException(NOT_FOUND);
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'document.opened',
          resourceType: 'document',
          resourceId: id,
        },
      });
      return {
        type: share.document.mimeType,
        data: share.document.content.data,
      };
    });
  }

  private async one(id: string) {
    const document = await this.prisma.document.findUniqueOrThrow({
      where: { id },
      select: { ...listFields, shares: this.activeShares() },
    });
    return this.view(document);
  }

  private activeShares() {
    return {
      where: { revokedAt: null },
      select: { sharedAt: true, doctor: doctorName },
      orderBy: { sharedAt: 'asc' as const },
    };
  }

  private view<
    T extends {
      shares: {
        sharedAt: Date;
        doctor: { id: string; user: { firstName: string; lastName: string } };
      }[];
    },
  >({ shares, ...document }: T) {
    return {
      ...document,
      shares: shares.map(({ sharedAt, doctor }) => ({
        sharedAt,
        doctor: doctorView(doctor),
      })),
    };
  }

  /** Doctors the patient has had an appointment with (not cancelled or moved). */
  private async doctorsSeen(patientId: string) {
    const doctors = await this.prisma.doctorProfile.findMany({
      where: {
        appointments: {
          some: { patientId, status: { notIn: ['cancelled', 'rescheduled'] } },
        },
      },
      select: doctorName.select,
      orderBy: { user: { lastName: 'asc' } },
    });
    return doctors.map(doctorView);
  }

  /** 404 unless the document is this patient's. */
  private async own(user: AuthUser, id: string) {
    const document = await this.prisma.document.findFirst({
      where: { id, patient: { userId: user.id } },
      select: { patientId: true, aiReadAt: true, labId: true },
    });
    if (!document) throw new NotFoundException(NOT_FOUND);
    return document;
  }

  private async patient(
    db: Prisma.TransactionClient,
    user: AuthUser,
    lock = false,
  ) {
    const patient = await db.patientProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!patient) throw new NotFoundException('Profil patient introuvable');
    if (lock) {
      // Two uploads at once can't go past the limit.
      await db.$queryRaw`SELECT id FROM patient_profiles WHERE id = ${patient.id}::uuid FOR UPDATE`;
    }
    return patient;
  }

  private async doctor(user: AuthUser) {
    const doctor = await this.prisma.doctorProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!doctor) throw new NotFoundException('Profil médecin introuvable');
    return doctor;
  }
}
