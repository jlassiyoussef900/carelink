import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { tunisDate } from '../availability/tunis-time.js';
import type { AuthUser } from '../common/current-user.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ExpenseInput, YearQuery } from './expenses.schemas.js';

type Db = Prisma.TransactionClient;

/** At most this many expenses per patient. */
export const MAX_EXPENSES = 1000;
const NOT_FOUND = 'Dépense introuvable';
// Neon can need a few seconds to wake up.
const TX = { maxWait: 10_000, timeout: 10_000 };

const fields = {
  id: true,
  spentOn: true,
  category: true,
  payee: true,
  amountMillimes: true,
  status: true,
  sentOn: true,
  reimbursedOn: true,
  reimbursedMillimes: true,
  childId: true,
  document: { select: { id: true, title: true } },
} satisfies Prisma.ExpenseSelect;
type Row = Prisma.ExpenseGetPayload<{ select: typeof fields }>;

const toMillimes = (dinars: number) => Math.round(dinars * 1000);
const toDay = (date: Date | null) => date && date.toISOString().slice(0, 10);

/**
 * Amounts are kept in millimes, so that totals are exact; the API speaks
 * dinars, and days as YYYY-MM-DD.
 */
const toView = (row: Row) => ({
  id: row.id,
  spentOn: toDay(row.spentOn),
  category: row.category,
  payee: row.payee,
  amount: row.amountMillimes / 1000,
  childId: row.childId,
  document: row.document,
  status: row.status,
  sentOn: toDay(row.sentOn),
  reimbursedOn: toDay(row.reimbursedOn),
  reimbursed:
    row.reimbursedMillimes === null ? null : row.reimbursedMillimes / 1000,
});

function toColumns(input: ExpenseInput) {
  const r = input.reimbursement;
  const sentOn = 'sentOn' in r ? r.sentOn : null;
  const paidBack = r.status === 'reimbursed' ? r : null;
  return {
    spentOn: new Date(input.spentOn),
    category: input.category,
    payee: input.payee,
    amountMillimes: toMillimes(input.amount),
    childId: input.childId ?? null,
    documentId: input.documentId ?? null,
    status: r.status,
    sentOn: sentOn ? new Date(sentOn) : null,
    reimbursedOn: paidBack && new Date(paidBack.reimbursedOn),
    reimbursedMillimes: paidBack && toMillimes(paidBack.amount),
  };
}

/**
 * What a patient paid for their health, and what they got back. A personal
 * notebook: CareLink sends nothing to an insurer, and nobody else sees it.
 */
@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  /** One year, its totals, and what the form needs. */
  async list(user: AuthUser, query: YearQuery) {
    const patientId = await this.patientId(this.prisma, user);
    const thisYear = Number(tunisDate(new Date()).slice(0, 4));
    const year = query.year ?? thisYear;
    const [rows, years, children, documents] = await Promise.all([
      this.prisma.expense.findMany({
        where: {
          patientId,
          spentOn: {
            gte: new Date(`${year}-01-01`),
            lt: new Date(`${year + 1}-01-01`),
          },
        },
        select: fields,
        orderBy: [{ spentOn: 'desc' }, { id: 'desc' }],
      }),
      this.prisma.$queryRaw<{ year: number }[]>`
        SELECT DISTINCT extract(year FROM spent_on)::int AS year
        FROM expenses WHERE patient_id = ${patientId}::uuid`,
      this.children(this.prisma, user),
      this.prisma.document.findMany({
        where: { patientId },
        select: { id: true, title: true, category: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    ]);
    const sum = (amount: (row: Row) => number) =>
      rows.reduce((total, row) => total + amount(row), 0);
    const paid = sum((row) => row.amountMillimes);
    const reimbursed = sum((row) => row.reimbursedMillimes ?? 0);
    const waiting = sum((row) =>
      row.status === 'sent' ? row.amountMillimes : 0,
    );
    return {
      year,
      /** Those with an expense, the one shown and the current one. */
      years: [
        ...new Set([thisYear, year, ...years.map((row) => row.year)]),
      ].sort((a, b) => b - a),
      totals: {
        paid: paid / 1000,
        reimbursed: reimbursed / 1000,
        left: (paid - reimbursed) / 1000,
        waiting: waiting / 1000,
      },
      items: rows.map(toView),
      children,
      documents,
    };
  }

  add(user: AuthUser, input: ExpenseInput) {
    return this.prisma.$transaction(async (tx) => {
      const patientId = await this.patientId(tx, user);
      if ((await tx.expense.count({ where: { patientId } })) >= MAX_EXPENSES) {
        throw new ConflictException(
          `Vous avez déjà ${MAX_EXPENSES} dépenses : supprimez-en une d’abord`,
        );
      }
      await this.checkLinks(tx, user, patientId, input);
      const row = await tx.expense.create({
        data: { ...toColumns(input), patientId },
        select: fields,
      });
      return toView(row);
    }, TX);
  }

  change(user: AuthUser, id: string, input: ExpenseInput) {
    return this.prisma.$transaction(async (tx) => {
      const patientId = await this.patientId(tx, user);
      const before = await tx.expense.findFirst({
        where: { id, patientId },
        select: { childId: true },
      });
      if (!before) throw new NotFoundException(NOT_FOUND);
      await this.checkLinks(tx, user, patientId, input, before.childId);
      const row = await tx.expense.update({
        where: { id },
        data: toColumns(input),
        select: fields,
      });
      return toView(row);
    }, TX);
  }

  async remove(user: AuthUser, id: string) {
    const { count } = await this.prisma.expense.deleteMany({
      where: { id, patient: { userId: user.id } },
    });
    if (count === 0) throw new NotFoundException(NOT_FOUND);
  }

  /**
   * The child is one the patient is the guardian of (or the one already on the
   * expense), and the document is the patient's own.
   */
  private async checkLinks(
    tx: Db,
    user: AuthUser,
    patientId: string,
    { childId, documentId }: ExpenseInput,
    childBefore?: string | null,
  ) {
    if (childId && childId !== childBefore) {
      const children = await this.children(tx, user);
      if (!children.some((child) => child.id === childId)) {
        throw new NotFoundException('Enfant introuvable');
      }
    }
    if (documentId) {
      const document = await tx.document.findFirst({
        where: { id: documentId, patientId },
        select: { id: true },
      });
      if (!document) throw new NotFoundException('Document introuvable');
    }
  }

  private async children(db: Db, user: AuthUser) {
    const links = await db.familyLink.findMany({
      where: { memberId: user.id, kind: 'guardian', status: 'active' },
      select: {
        patient: {
          select: { id: true, user: { select: { firstName: true } } },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    return links.map(({ patient }) => ({
      id: patient.id,
      firstName: patient.user.firstName,
    }));
  }

  private async patientId(db: Db, user: AuthUser) {
    const patient = await db.patientProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!patient) throw new ForbiddenException('Profil patient introuvable');
    return patient.id;
  }
}
