import { inTransaction } from './transaction.js';

describe('inTransaction', () => {
  it('opens a transaction when the client can', async () => {
    const tx = { name: 'tx' };
    const db = { $transaction: vi.fn((work: (t: unknown) => unknown) => work(tx)) };
    const work = vi.fn(async (client: unknown) => client);

    await expect(inTransaction(db as never, work)).resolves.toBe(tx);
    expect(db.$transaction).toHaveBeenCalledOnce();
  });

  it('reuses the transaction it is already in', async () => {
    const tx = { name: 'tx' };
    const work = vi.fn(async (client: unknown) => client);

    await expect(inTransaction(tx as never, work)).resolves.toBe(tx);
  });
});
