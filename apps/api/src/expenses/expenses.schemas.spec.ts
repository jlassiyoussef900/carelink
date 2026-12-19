import { expenseSchema } from './expenses.schemas.js';

const base = {
  spentOn: '2026-03-10',
  category: 'consultation',
  amount: 60,
  reimbursement: { status: 'to_send' },
};
const ok = (change: object) =>
  expenseSchema.safeParse({ ...base, ...change }).success;

describe('expenseSchema', () => {
  it('accepts each status with its own fields', () => {
    expect(ok({})).toBe(true);
    expect(ok({ amount: 12.345, payee: '  ' })).toBe(true);
    for (const reimbursement of [
      { status: 'not_applicable' },
      { status: 'sent', sentOn: '2026-03-10' },
      { status: 'refused' },
      { status: 'refused', sentOn: '2026-03-12' },
      { status: 'reimbursed', reimbursedOn: '2026-03-10', amount: 60 },
    ]) {
      expect(ok({ reimbursement }), JSON.stringify(reimbursement)).toBe(true);
    }
  });

  it('refuses wrong amounts and dates', () => {
    expect(ok({ amount: 0 })).toBe(false);
    expect(ok({ amount: -5 })).toBe(false);
    expect(ok({ amount: 1.2345 })).toBe(false);
    expect(ok({ amount: 100_001 })).toBe(false);
    expect(ok({ spentOn: '2999-01-01' })).toBe(false);
    expect(ok({ spentOn: '1999-12-31' })).toBe(false);
    expect(ok({ spentOn: '2026-02-30' })).toBe(false);
  });

  it('refuses a reimbursement that does not fit', () => {
    for (const reimbursement of [
      { status: 'sent' },
      { status: 'to_send', sentOn: '2026-03-12' },
      { status: 'sent', sentOn: '2026-03-09' },
      { status: 'reimbursed', amount: 10 },
      { status: 'reimbursed', reimbursedOn: '2026-03-20', amount: 60.001 },
      { status: 'reimbursed', reimbursedOn: '2026-03-20', amount: 0 },
      {
        status: 'reimbursed',
        sentOn: '2026-03-15',
        reimbursedOn: '2026-03-14',
        amount: 10,
      },
    ]) {
      expect(ok({ reimbursement }), JSON.stringify(reimbursement)).toBe(false);
    }
  });
});
