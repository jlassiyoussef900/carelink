import type { AuthUser } from '../src/common/current-user.js';
import { DocumentReader } from '../src/documents/document-reader.js';
import type {
  AppointmentStatus,
  Prisma,
  Role,
} from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anId = crypto.randomUUID();
const pdf = Buffer.from('%PDF-1.4\n% fake test document\n%%EOF\n');
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2]);
const fields = { title: 'Analyse de sang', category: 'lab_result' };

describe('document requests', () => {
  it('keeps each route for its role', async () => {
    const nobody = await startApi({});
    await nobody.get('/documents').expect(401);
    await nobody.get('/doctors/me/documents').expect(401);
    const doctor = await startApi({}, { id: anId, roles: ['doctor'] });
    await doctor.get('/documents').expect(403);
    await doctor.get(`/documents/${anId}/file`).expect(403);
    const patient = await startApi({}, { id: anId, roles: ['patient'] });
    await patient.get('/doctors/me/documents').expect(403);
    await patient.get(`/doctors/me/documents/${anId}/file`).expect(403);
  });

  it.each([
    { ...fields, category: 'x-ray' },
    { ...fields, title: ' ' },
    { ...fields, documentDate: '2999-01-01' },
    { ...fields, documentDate: '2030-02-30' },
  ])('refuses the fields %j', async (body) => {
    const request = (await startApi({}, { id: anId, roles: ['patient'] }))
      .post('/documents')
      .attach('file', pdf, 'a.pdf');
    for (const [key, value] of Object.entries(body)) request.field(key, value);
    await request.expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('documents', () => {
  const rolledBack = useRolledBack();

  async function setup(tx: Prisma.TransactionClient) {
    const name = crypto.randomUUID();
    const account = (role: Role, lastName: string) => ({
      email: `${crypto.randomUUID()}@test.invalid`,
      passwordHash: 'x',
      firstName: 'Test',
      lastName,
      roles: { create: { role } },
    });
    const specialty = await tx.specialty.create({ data: { name } });
    const city = await tx.city.create({ data: { name, governorate: name } });
    const newDoctor = (lastName: string) =>
      tx.doctorProfile.create({
        data: {
          licenseNumber: crypto.randomUUID(),
          specialty: { connect: { id: specialty.id } },
          city: { connect: { id: city.id } },
          user: { create: account('doctor', lastName) },
        },
      });
    const newPatient = (lastName: string) =>
      tx.patientProfile.create({
        data: { user: { create: account('patient', lastName) } },
      });
    let hour = 0;
    const book = (
      doctorId: string,
      patientId: string,
      status: AppointmentStatus = 'completed',
    ) => {
      const startsAt = new Date(Date.UTC(2030, 0, 7, 8 + hour++));
      return tx.appointment.create({
        data: {
          doctorId,
          patientId,
          startsAt,
          endsAt: new Date(startsAt.getTime() + 30 * 60_000),
          status,
        },
      });
    };
    const as = (id: string, role: Role) =>
      startApi(tx, { id, roles: [role] } satisfies AuthUser);
    return { newDoctor, newPatient, book, as };
  }
  const upload = (
    api: Awaited<ReturnType<typeof startApi>>,
    file: Buffer,
    body: Record<string, string> = fields,
  ) => {
    const request = api.post('/documents').attach('file', file, 'file');
    for (const [key, value] of Object.entries(body)) request.field(key, value);
    return request;
  };

  it('keeps a PDF or a photo, and only for its patient', () =>
    rolledBack(async (tx) => {
      const { newPatient, as } = await setup(tx);
      const sami = await newPatient('Sami');
      const api = await as(sami.userId, 'patient');

      const created = await upload(api, pdf, {
        ...fields,
        documentDate: '2026-12-01',
      }).expect(201);
      expect(created.body).toMatchObject({
        title: 'Analyse de sang',
        category: 'lab_result',
        documentDate: '2026-12-01T00:00:00.000Z',
        mimeType: 'application/pdf',
        sizeBytes: pdf.length,
        aiText: null,
        shares: [],
      });
      await upload(api, png, { title: 'Photo', category: 'other' }).expect(201);
      // A text file named .pdf, or no file at all: refused.
      await upload(api, Buffer.from('hello, not a pdf')).expect(400);
      await api
        .post('/documents')
        .field('title', 'x')
        .field('category', 'other')
        .expect(400);

      const { body } = await api.get('/documents').expect(200);
      expect(body.documents.map((d: { title: string }) => d.title)).toEqual([
        'Photo',
        'Analyse de sang',
      ]);
      expect(body.documents[0]).not.toHaveProperty('content');

      const file = await api
        .get(`/documents/${created.body.id}/file`)
        .buffer(true)
        .parse((res, done) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () => done(null, Buffer.concat(chunks)));
        })
        .expect(200);
      expect(file.headers['content-type']).toBe('application/pdf');
      expect(file.headers['cache-control']).toBe('private, no-store');
      expect(file.headers['x-content-type-options']).toBe('nosniff');
      expect(Buffer.compare(file.body as Buffer, pdf)).toBe(0);

      // Someone else: nothing, as if it didn't exist.
      const other = await as((await newPatient('Other')).userId, 'patient');
      await other.get(`/documents/${created.body.id}/file`).expect(404);
      await other
        .patch(`/documents/${created.body.id}`)
        .send({ title: 'x' })
        .expect(404);
      await other.delete(`/documents/${created.body.id}`).expect(404);
      expect(
        (await other.get('/documents').expect(200)).body.documents,
      ).toEqual([]);

      await api
        .patch(`/documents/${created.body.id}`)
        .send({ title: 'Bilan', category: 'report', documentDate: null })
        .expect(200);
      await api.delete(`/documents/${created.body.id}`).expect(204);
      expect(await tx.document.count({ where: { patientId: sami.id } })).toBe(
        1,
      );
      expect(
        await tx.documentContent.count({
          where: { documentId: created.body.id },
        }),
      ).toBe(0);
    }));

  it('marks the text read by AI until the patient checks it', () =>
    rolledBack(async (tx) => {
      const { newPatient, as } = await setup(tx);
      const read = vi
        .spyOn(DocumentReader.prototype, 'read')
        .mockResolvedValue('Glycémie : 1,02 g/L');
      try {
        const sami = await newPatient('Sami');
        const api = await as(sami.userId, 'patient');
        const { body: doc } = await upload(api, pdf).expect(201);
        await api
          .patch(`/documents/${doc.id}`)
          .send({ checkedText: 'x' })
          .expect(400);

        const { body: readOnce } = await api
          .post(`/documents/${doc.id}/read-text`)
          .expect(200);
        expect(read).toHaveBeenCalledWith(
          expect.any(Buffer),
          'application/pdf',
        );
        expect(readOnce).toMatchObject({
          aiText: 'Glycémie : 1,02 g/L',
          textCheckedAt: null,
        });
        expect(readOnce.aiReadAt).toEqual(expect.any(String));

        const { body: checked } = await api
          .patch(`/documents/${doc.id}`)
          .send({ checkedText: '  Glycémie : 1,05 g/L ' })
          .expect(200);
        expect(checked.aiText).toBe('Glycémie : 1,05 g/L');
        expect(checked.textCheckedAt).toEqual(expect.any(String));
        // Read again: to be checked again.
        const { body: again } = await api
          .post(`/documents/${doc.id}/read-text`)
          .expect(200);
        expect(again.textCheckedAt).toBeNull();
      } finally {
        read.mockRestore();
      }
    }));

  it('shares a document with a doctor the patient has seen, until withdrawn', () =>
    rolledBack(async (tx) => {
      const { newDoctor, newPatient, book, as } = await setup(tx);
      const amira = await newDoctor('Amira');
      const karim = await newDoctor('Karim');
      const never = await newDoctor('Never');
      const sami = await newPatient('Sami');
      await book(amira.id, sami.id, 'completed');
      await book(karim.id, sami.id, 'pending');
      await book(never.id, sami.id, 'cancelled');
      const api = await as(sami.userId, 'patient');
      const { body: doc } = await upload(api, pdf).expect(201);

      const { body: list } = await api.get('/documents').expect(200);
      expect(list.doctors.map((d: { lastName: string }) => d.lastName)).toEqual(
        ['Amira', 'Karim'],
      );
      await api.put(`/documents/${doc.id}/shares/${never.id}`).expect(403);
      await api.put(`/documents/${doc.id}/shares/${anId}`).expect(403);
      const { body: shared } = await api
        .put(`/documents/${doc.id}/shares/${amira.id}`)
        .expect(200);
      expect(shared.shares).toMatchObject([
        { doctor: { id: amira.id, lastName: 'Amira' } },
      ]);

      const asAmira = await as(amira.userId, 'doctor');
      const { body: seen } = await asAmira
        .get('/doctors/me/documents')
        .expect(200);
      expect(seen).toMatchObject([
        { id: doc.id, title: 'Analyse de sang', patient: { lastName: 'Sami' } },
      ]);
      await asAmira.get(`/doctors/me/documents/${doc.id}/file`).expect(200);
      const audit = await tx.auditLog.findMany({
        where: { actorId: amira.userId, action: 'document.opened' },
      });
      expect(audit.map((row) => row.resourceId)).toEqual([doc.id]);

      // Not shared with Karim.
      const asKarim = await as(karim.userId, 'doctor');
      expect(
        (await asKarim.get('/doctors/me/documents').expect(200)).body,
      ).toEqual([]);
      await asKarim.get(`/doctors/me/documents/${doc.id}/file`).expect(404);

      // Withdrawn: gone at once. Shared again: back.
      await api.delete(`/documents/${doc.id}/shares/${amira.id}`).expect(200);
      expect(
        (await asAmira.get('/doctors/me/documents').expect(200)).body,
      ).toEqual([]);
      await asAmira.get(`/doctors/me/documents/${doc.id}/file`).expect(404);
      await api.put(`/documents/${doc.id}/shares/${amira.id}`).expect(200);
      await asAmira.get(`/doctors/me/documents/${doc.id}/file`).expect(200);
      // Deleted by the patient: gone for the doctor too.
      await api.delete(`/documents/${doc.id}`).expect(204);
      await asAmira.get(`/doctors/me/documents/${doc.id}/file`).expect(404);
    }));

  it('keeps at most 50 documents for one patient', () =>
    rolledBack(async (tx) => {
      const { newPatient, as } = await setup(tx);
      const sami = await newPatient('Sami');
      for (let i = 0; i < 50; i++) {
        await tx.document.create({
          data: {
            patientId: sami.id,
            title: `Doc ${i}`,
            category: 'other',
            mimeType: 'application/pdf',
            sizeBytes: pdf.length,
            content: { create: { data: new Uint8Array(pdf) } },
          },
        });
      }
      const res = await upload(await as(sami.userId, 'patient'), pdf).expect(
        400,
      );
      expect(res.body.message).toMatch(/50 documents/);
    }));
});
