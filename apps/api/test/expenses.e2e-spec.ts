import type { AuthUser } from '../src/common/current-user.js';
import type { Prisma, Role } from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anId = crypto.randomUUID();
const expense = {
  spentOn: '2025-03-10',
  category: 'consultation',
  payee: 'Cabinet Test',
  amount: 60,
  reimbursement: { status: 'to_send' },
};

describe('expense requests', () => {
  it('are for patients only', async () => {
    await (await startApi({})).get('/expenses').expect(401);
    for (const role of ['doctor', 'secretary', 'admin', 'lab'] as Role[]) {
      const api = await startApi({}, { id: anId, roles: [role] });
      await api.get('/expenses').expect(403);
      await api.post('/expenses').send(expense).expect(403);
    }
  });

  it('are not open to family members', async () => {
    const api = await startApi({}, { id: anId, roles: ['patient'] });
    await api.get('/expenses').set('X-Patient-Id', anId).expect(400);
  });

  it('are checked', async () => {
    const api = await startApi({}, { id: anId, roles: ['patient'] });
    await api.get('/expenses?year=26').expect(400);
    await api.put('/expenses/1').send(expense).expect(400);
    const { body } = await api
      .post('/expenses')
      .send({
        ...expense,
        reimbursement: {
          status: 'reimbursed',
          reimbursedOn: '2025-04-01',
          amount: 61,
        },
      })
      .expect(400);
    expect(JSON.stringify(body)).toContain('dépasse le montant payé');
  });
});

describe.skipIf(!process.env.DATABASE_URL)('expenses', () => {
  const rolledBack = useRolledBack();

  const newPatient = (tx: Prisma.TransactionClient, firstName: string) =>
    tx.patientProfile.create({
      data: {
        user: {
          create: {
            email: `${crypto.randomUUID()}@test.invalid`,
            passwordHash: 'x',
            firstName,
            lastName: 'Test',
            roles: { create: { role: 'patient' } },
          },
        },
      },
    });
  const as = (tx: Prisma.TransactionClient, id: string) =>
    startApi(tx, { id, roles: ['patient'] } satisfies AuthUser);
  const addChild = async (
    api: Awaited<ReturnType<typeof startApi>>,
    firstName: string,
  ) => {
    const { body } = await api
      .post('/family/children')
      .send({
        firstName,
        lastName: 'Test',
        dateOfBirth: '2020-05-04',
        relationship: 'parent',
        guardianConfirmed: true,
      })
      .expect(201);
    return body.patientId as string;
  };

  it('adds up one year, to the millime', () =>
    rolledBack(async (tx) => {
      const api = await as(tx, (await newPatient(tx, 'Sami')).userId);
      const add = (change: object) =>
        api
          .post('/expenses')
          .send({ ...expense, ...change })
          .expect(201);
      await add({ amount: 0.1 });
      await add({
        amount: 0.2,
        reimbursement: { status: 'sent', sentOn: '2025-03-11' },
      });
      const { body: back } = await add({
        spentOn: '2025-12-31',
        amount: 45.5,
        reimbursement: {
          status: 'reimbursed',
          sentOn: '2025-12-31',
          reimbursedOn: '2026-01-15',
          amount: 30.25,
        },
      });
      expect(back).toMatchObject({
        spentOn: '2025-12-31',
        status: 'reimbursed',
        reimbursedOn: '2026-01-15',
        reimbursed: 30.25,
        childId: null,
        document: null,
      });
      await add({ spentOn: '2024-12-31', amount: 900 });

      const { body } = await api.get('/expenses?year=2025').expect(200);
      expect(body.totals).toEqual({
        paid: 45.8,
        reimbursed: 30.25,
        left: 15.55,
        waiting: 0.2,
      });
      expect(body.items.map((item: { amount: number }) => item.amount)).toEqual(
        [45.5, 0.2, 0.1],
      );
      expect(body.years).toEqual(expect.arrayContaining([2025, 2024]));
      const empty = await api.get('/expenses?year=2001').expect(200);
      expect(empty.body.items).toEqual([]);
      expect(empty.body.totals.paid).toBe(0);
    }));

  it('changes, corrects and deletes, only for the owner', () =>
    rolledBack(async (tx) => {
      const api = await as(tx, (await newPatient(tx, 'Sami')).userId);
      const other = await as(tx, (await newPatient(tx, 'Ines')).userId);
      const paidBack = {
        ...expense,
        reimbursement: {
          status: 'reimbursed',
          reimbursedOn: '2025-04-01',
          amount: 42,
        },
      };
      const { id } = (await api.post('/expenses').send(paidBack).expect(201))
        .body;
      await other.put(`/expenses/${id}`).send(expense).expect(404);
      await other.delete(`/expenses/${id}`).expect(404);
      expect(
        (await other.get('/expenses?year=2025').expect(200)).body.items,
      ).toEqual([]);

      // Back to "sent": what belonged to the old status is gone.
      const { body } = await api
        .put(`/expenses/${id}`)
        .send({
          ...expense,
          payee: '',
          reimbursement: { status: 'sent', sentOn: '2025-03-12' },
        })
        .expect(200);
      expect(body).toMatchObject({
        payee: null,
        status: 'sent',
        sentOn: '2025-03-12',
        reimbursedOn: null,
        reimbursed: null,
      });
      await api.delete(`/expenses/${id}`).expect(204);
      await api.delete(`/expenses/${id}`).expect(404);
    }));

  it('can be for a child of the patient, and only theirs', () =>
    rolledBack(async (tx) => {
      const parent = await newPatient(tx, 'Sami');
      const other = await newPatient(tx, 'Ines');
      const api = await as(tx, parent.userId);
      const childId = await addChild(api, 'Lina');
      const strangerId = await addChild(await as(tx, other.userId), 'Adam');

      for (const id of [strangerId, other.id, parent.id, anId]) {
        await api
          .post('/expenses')
          .send({ ...expense, childId: id })
          .expect(404);
      }
      const { body } = await api
        .post('/expenses')
        .send({ ...expense, childId })
        .expect(201);
      expect(body.childId).toBe(childId);
      expect((await api.get('/expenses').expect(200)).body.children).toEqual([
        { id: childId, firstName: 'Lina' },
      ]);

      // The profile is used: without it, the expense would look like Sami's.
      await api.delete(`/family/children/${childId}`).expect(409);
      await api.delete(`/expenses/${body.id}`).expect(204);
      await api.delete(`/family/children/${childId}`).expect(204);
    }));

  it('links the patient’s own invoice, and stays when it is deleted', () =>
    rolledBack(async (tx) => {
      const owner = await newPatient(tx, 'Sami');
      const other = await newPatient(tx, 'Ines');
      const invoice = (patientId: string) =>
        tx.document.create({
          data: {
            patientId,
            title: 'Facture',
            category: 'invoice',
            mimeType: 'application/pdf',
            sizeBytes: 1,
          },
        });
      const mine = await invoice(owner.id);
      const theirs = await invoice(other.id);
      const api = await as(tx, owner.userId);
      await api
        .post('/expenses')
        .send({ ...expense, documentId: theirs.id })
        .expect(404);
      const { body } = await api
        .post('/expenses')
        .send({ ...expense, documentId: mine.id })
        .expect(201);
      expect(body.document).toEqual({ id: mine.id, title: 'Facture' });
      await api.delete(`/documents/${mine.id}`).expect(204);
      const list = await api.get('/expenses?year=2025').expect(200);
      expect(list.body.items).toMatchObject([{ id: body.id, document: null }]);
      expect(list.body.documents).toEqual([]);
    }));

  it.each([
    [
      'a refund above the amount',
      {
        amountMillimes: 100,
        status: 'reimbursed',
        reimbursedOn: new Date('2025-04-01'),
        reimbursedMillimes: 101,
      },
    ],
    [
      'a refund without its status',
      { amountMillimes: 100, reimbursedMillimes: 50 },
    ],
    ['nothing paid', { amountMillimes: 0 }],
    [
      'sent before it was paid',
      { amountMillimes: 100, status: 'sent', sentOn: new Date('2025-03-01') },
    ],
  ] as const)('the database refuses %s', (_, data) =>
    rolledBack(async (tx) => {
      const { id: patientId } = await newPatient(tx, 'Sami');
      await expect(
        tx.expense.create({
          data: {
            patientId,
            spentOn: new Date('2025-03-10'),
            category: 'other',
            ...data,
          },
        }),
      ).rejects.toThrow(/check constraint/);
    }),
  );
});
