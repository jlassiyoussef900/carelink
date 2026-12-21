import type { AuthUser } from '../src/common/current-user.js';
import type { Prisma, Role } from '../src/generated/prisma/client.js';
import { toSearchText } from '../src/medicines/search-text.js';
import { MAX_ALERTS } from '../src/stock-alerts/stock-alerts.service.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anId = crypto.randomUUID();

describe('stock alert requests', () => {
  it('are for patients only', async () => {
    await (await startApi({})).get('/stock-alerts').expect(401);
    for (const role of [
      'doctor',
      'secretary',
      'admin',
      'pharmacist',
      'lab',
    ] as Role[]) {
      const api = await startApi({}, { id: anId, roles: [role] });
      await api.get('/stock-alerts').expect(403);
      await api.put(`/stock-alerts/${anId}`).expect(403);
      await api.delete(`/stock-alerts/${anId}`).expect(403);
    }
  });

  it('are not open to family members', async () => {
    const api = await startApi({}, { id: anId, roles: ['patient'] });
    await api.get('/stock-alerts').set('X-Patient-Id', anId).expect(400);
    await api
      .put(`/stock-alerts/${anId}`)
      .set('X-Patient-Id', anId)
      .expect(400);
  });

  it('check the medicine id', async () => {
    const api = await startApi({}, { id: anId, roles: ['patient'] });
    await api.put('/stock-alerts/1').expect(400);
    await api.delete('/stock-alerts/1').expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('stock alerts', () => {
  const rolledBack = useRolledBack();

  async function setup(tx: Prisma.TransactionClient) {
    const tag = crypto.randomUUID().slice(0, 8);
    const city = await tx.city.create({
      data: { name: `Ville ${tag}`, governorate: 'Test' },
    });
    const pharmacy = (name: string) =>
      tx.pharmacy.create({
        data: { name: `${name} ${tag}`, cityId: city.id, address: '1 rue' },
      });
    const pharmacist = async (pharmacyId: string): Promise<AuthUser> => {
      const user = await tx.user.create({
        data: {
          email: `ph-${crypto.randomUUID()}@example.test`,
          passwordHash: 'x',
          firstName: 'Ph',
          lastName: tag,
          roles: { create: { role: 'pharmacist' } },
          pharmacies: { create: { pharmacyId } },
        },
      });
      return { id: user.id, roles: ['pharmacist'] };
    };
    const patient = async (): Promise<AuthUser> => {
      const user = await tx.user.create({
        data: {
          email: `pa-${crypto.randomUUID()}@example.test`,
          passwordHash: 'x',
          firstName: 'Pa',
          lastName: tag,
          roles: { create: { role: 'patient' } },
          patientProfile: { create: {} },
        },
      });
      return { id: user.id, roles: ['patient'] };
    };
    const medicine = (name: string) => {
      const data = {
        name: `${name}-${tag}`,
        molecule: `Mol${tag}`,
        dosage: '100 µg',
        form: 'spray',
        stock: 'out_of_stock' as const,
      };
      return tx.medicine.create({
        data: { ...data, searchText: toSearchText(data.name, data.molecule) },
      });
    };
    const notices = (userId: string) =>
      tx.notification.findMany({
        where: { userId, type: 'stock_back' },
        select: { content: true, medicineId: true },
      });
    return { tag, city, pharmacy, pharmacist, patient, medicine, notices };
  }

  it('asks, asks twice, lists and stops', () =>
    rolledBack(async (tx) => {
      const { medicine, patient } = await setup(tx);
      const spray = await medicine('Spray');
      const api = await startApi(tx, await patient());

      await api.put(`/stock-alerts/${spray.id}`).expect(204);
      await api.put(`/stock-alerts/${spray.id}`).expect(204);
      const { body } = await api.get('/stock-alerts').expect(200);
      expect(body).toEqual([
        {
          createdAt: expect.any(String),
          medicine: {
            id: spray.id,
            name: spray.name,
            molecule: spray.molecule,
            dosage: '100 µg',
            form: 'spray',
          },
        },
      ]);

      await api.delete(`/stock-alerts/${spray.id}`).expect(204);
      await api.delete(`/stock-alerts/${spray.id}`).expect(204);
      expect((await api.get('/stock-alerts').expect(200)).body).toEqual([]);
    }));

  it('refuses an unknown medicine, one in stock, and more than 20', () =>
    rolledBack(async (tx) => {
      const { medicine, patient, pharmacy } = await setup(tx);
      const api = await startApi(tx, await patient());
      await api.put(`/stock-alerts/${anId}`).expect(404);

      const there = await medicine('There');
      const { id } = await pharmacy('Pharmacie');
      await tx.pharmacyStock.create({
        data: { pharmacyId: id, medicineId: there.id, status: 'low' },
      });
      const refused = await api.put(`/stock-alerts/${there.id}`).expect(409);
      expect(refused.body.message).toContain('Une pharmacie a déjà');

      // A pharmacy that has none doesn't count.
      const gone = await medicine('Gone');
      await tx.pharmacyStock.create({
        data: { pharmacyId: id, medicineId: gone.id, status: 'out_of_stock' },
      });
      await api.put(`/stock-alerts/${gone.id}`).expect(204);

      for (let i = 1; i < MAX_ALERTS; i++) {
        await api
          .put(`/stock-alerts/${(await medicine(`M${i}`)).id}`)
          .expect(204);
      }
      const extra = await medicine('Extra');
      const full = await api.put(`/stock-alerts/${extra.id}`).expect(409);
      expect(full.body.message).toContain('20 médicaments');
      // Asking again for one already waiting is still fine.
      await api.put(`/stock-alerts/${gone.id}`).expect(204);
    }));

  it('never shows or stops the alerts of another patient', () =>
    rolledBack(async (tx) => {
      const { medicine, patient } = await setup(tx);
      const spray = await medicine('Spray');
      const sami = await startApi(tx, await patient());
      const ines = await startApi(tx, await patient());
      await sami.put(`/stock-alerts/${spray.id}`).expect(204);

      expect((await ines.get('/stock-alerts').expect(200)).body).toEqual([]);
      await ines.delete(`/stock-alerts/${spray.id}`).expect(204);
      expect((await sami.get('/stock-alerts').expect(200)).body).toHaveLength(
        1,
      );
    }));

  it('tells each waiting patient once, when a pharmacy has it again', () =>
    rolledBack(async (tx) => {
      const { medicine, patient, pharmacy, pharmacist, notices, city } =
        await setup(tx);
      const spray = await medicine('Spray');
      const other = await medicine('Other');
      const sami = await patient();
      const ines = await patient();
      await (
        await startApi(tx, sami)
      )
        .put(`/stock-alerts/${spray.id}`)
        .expect(204);
      await (
        await startApi(tx, ines)
      )
        .put(`/stock-alerts/${spray.id}`)
        .expect(204);
      await (
        await startApi(tx, ines)
      )
        .put(`/stock-alerts/${other.id}`)
        .expect(204);

      const centrale = await pharmacy('Pharmacie Centrale');
      const ph = await startApi(tx, await pharmacist(centrale.id));
      // Out of stock is not back.
      await ph
        .put(`/pharmacies/${centrale.id}/stock/${spray.id}`)
        .send({ status: 'out_of_stock' })
        .expect(200);
      expect(await notices(sami.id)).toEqual([]);

      const saved = await ph
        .put(`/pharmacies/${centrale.id}/stock/${spray.id}`)
        .send({ status: 'available' })
        .expect(200);
      expect(saved.body).not.toHaveProperty('pharmacy');
      expect(saved.body).toMatchObject({ status: 'available' });
      const text = `${spray.name} 100 µg est de nouveau disponible : ${centrale.name}, ${city.name}. Appelez avant de vous déplacer.`;
      expect(await notices(sami.id)).toEqual([
        { content: text, medicineId: spray.id },
      ]);
      expect(await notices(ines.id)).toEqual([
        { content: text, medicineId: spray.id },
      ]);
      // The alert is finished; the other one still waits.
      expect(
        await tx.stockAlert.count({ where: { medicineId: spray.id } }),
      ).toBe(0);
      expect(
        await tx.stockAlert.count({ where: { medicineId: other.id } }),
      ).toBe(1);

      // Saving again sends nothing more.
      await ph
        .put(`/pharmacies/${centrale.id}/stock/${spray.id}`)
        .send({ status: 'low' })
        .expect(200);
      expect(await notices(sami.id)).toHaveLength(1);

      // "Low" counts as back too.
      await ph
        .put(`/pharmacies/${centrale.id}/stock/${other.id}`)
        .send({ status: 'low' })
        .expect(200);
      expect(await notices(ines.id)).toHaveLength(2);

      // The notice opens the medicine's page.
      const bell = await (
        await startApi(tx, sami)
      )
        .get('/notifications')
        .expect(200);
      expect(bell.body.notifications[0]).toMatchObject({
        type: 'stock_back',
        medicineId: spray.id,
      });
    }));

  it('shows the pharmacist nobody who waits', () =>
    rolledBack(async (tx) => {
      const { medicine, patient, pharmacy, pharmacist } = await setup(tx);
      const spray = await medicine('Spray');
      await (
        await startApi(tx, await patient())
      )
        .put(`/stock-alerts/${spray.id}`)
        .expect(204);
      const { id } = await pharmacy('Pharmacie');
      const ph = await startApi(tx, await pharmacist(id));
      const manage = await ph.get(`/pharmacies/${id}/manage`).expect(200);
      expect(JSON.stringify(manage.body)).not.toMatch(/alert|Pa /i);
      await ph.get('/stock-alerts').expect(403);
    }));
});
