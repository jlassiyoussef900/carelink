import { startApi } from './start-api.js';

const anyId = '01a27b13-0000-7000-8000-000000000000';
const path = '/patients/me/appointments';

describe('patient appointments access', () => {
  it('needs a login', async () => {
    await (await startApi({})).get(path).expect(401);
  });

  it('is refused to a doctor', async () => {
    const api = await startApi({}, { id: anyId, roles: ['doctor'] });
    await api.get(path).expect(403);
  });

  it('refuses an unknown parameter', async () => {
    const api = await startApi({}, { id: anyId, roles: ['patient'] });
    await api.get(`${path}?page=2`).expect(400);
  });
});
