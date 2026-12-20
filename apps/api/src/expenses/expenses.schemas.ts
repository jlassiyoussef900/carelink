import { z } from 'zod';
import { tunisDate } from '../availability/tunis-time.js';

export const expenseIdSchema = z.uuid();

export const EXPENSE_CATEGORIES = [
  'consultation',
  'medicines',
  'analyses',
  'imaging',
  'dental',
  'other',
] as const;

/** A day that has already come, in Tunis. */
const day = z.iso.date().refine((value) => value <= tunisDate(new Date()), {
  error: 'La date est dans le futur',
});
/** Dinars, with at most 3 decimals (1 dinar = 1000 millimes). */
const dinars = z.number().positive().max(100_000).multipleOf(0.001);

/** What the patient knows about the reimbursement. Each status has its own fields. */
const reimbursement = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('to_send') }),
  z.strictObject({ status: z.literal('not_applicable') }),
  z.strictObject({ status: z.literal('sent'), sentOn: day }),
  z.strictObject({ status: z.literal('refused'), sentOn: day.nullish() }),
  z.strictObject({
    status: z.literal('reimbursed'),
    sentOn: day.nullish(),
    reimbursedOn: day,
    amount: dinars,
  }),
]);

/** The whole expense, to add one and to change one. */
export const expenseSchema = z
  .strictObject({
    spentOn: day.refine((value) => value >= '2000-01-01', {
      error: 'La date est trop ancienne',
    }),
    category: z.enum(EXPENSE_CATEGORIES),
    /** PostgreSQL can't store \0. */
    payee: z
      .string()
      .trim()
      .max(120)
      .refine((value) => !value.includes('\0'), 'Caractère non accepté')
      .nullish()
      .transform((value) => value || null),
    amount: dinars,
    /** A child of the patient. Without it, the expense is for the patient. */
    childId: z.uuid().nullish(),
    documentId: z.uuid().nullish(),
    reimbursement,
  })
  .superRefine(({ spentOn, amount, reimbursement: r }, ctx) => {
    const refuse = (message: string, field: string) =>
      ctx.addIssue({
        code: 'custom',
        message,
        path: ['reimbursement', field],
      });
    const sentOn = 'sentOn' in r ? r.sentOn : null;
    if (sentOn && sentOn < spentOn) {
      refuse('L’envoi est avant la dépense', 'sentOn');
    }
    if (r.status !== 'reimbursed') return;
    if (r.reimbursedOn < (sentOn ?? spentOn)) {
      refuse(
        'Le remboursement est avant la dépense ou l’envoi',
        'reimbursedOn',
      );
    }
    if (r.amount > amount) {
      refuse('Le remboursement dépasse le montant payé', 'amount');
    }
  });
export type ExpenseInput = z.infer<typeof expenseSchema>;

export const yearSchema = z.strictObject({
  year: z
    .string()
    .regex(/^20\d{2}$/, 'Écrivez une année comme 2026')
    .transform(Number)
    .optional(),
});
export type YearQuery = z.infer<typeof yearSchema>;
