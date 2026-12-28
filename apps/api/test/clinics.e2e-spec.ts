import {
  startOfTunisDay,
  tunisDate,
  tunisWeekday,
} from '../src/availability/tunis-time.js';
import type {
  AppointmentStatus,
  Prisma,
  Role,
} from '../src/generated/prisma/client.js';
import { useRolledBack } from './rolled-back.js';
import { startApi } from './start-api.js';

const anId = crypto.randomUUID();
const HOUR = 60 * 60 * 1000;

describe('clinic requests', () => {
  it('keeps each route for its role', async () => {
    const nobody = await startApi({});
    await nobody.get('/clinics/mine').expect(401);
    await nobody.get('/doctors/me/clinic').expect(401);
    const clinic = await startApi({}, { id: anId, roles: ['clinic'] });
    await clinic.post('/clinics').send({}).expect(403);
    await clinic.get('/doctors/me/clinic').expect(403);
    await clinic.post(`/doctors/me/clinic/${anId}/accept`).expect(403);
    await clinic.get('/clinics/not-an-id').expect(400);
    for (const role of ['patient', 'doctor', 'secretary', 'admin'] as Role[]) {
      const other = await startApi({}, { id: anId, roles: [role] });
      const path = `/clinics/${anId}`;
      await other.get('/clinics/mine').expect(403);
      await other.get(`${path}/manage`).expect(403);
      await other.get(`${path}/totals`).expect(403);
      await other.put(`${path}/profile`).send({}).expect(403);
      await other.post(`${path}/departments`).send({}).expect(403);
      await other.put(`${path}/departments/1`).send({}).expect(403);
      await other.delete(`${path}/departments/1`).expect(403);
      await other.post(`${path}/doctors`).send({}).expect(403);
      await other.put(`${path}/doctors/${anId}`).send({}).expect(403);
      await other.delete(`${path}/doctors/${anId}`).expect(403);
    }
  });

  it('refuses wrong values', async () => {
    const api = await startApi({}, { id: anId, roles: ['clinic'] });
    const path = `/clinics/${anId}`;
    await api
      .put(`${path}/profile`)
      .send({ address: ' ', phone: null, presentation: null })
      .expect(400);
    // The name and the kind stay the admin's.
    await api
      .put(`${path}/profile`)
      .send({ address: 'x', phone: null, presentation: null, name: 'Autre' })
      .expect(400);
    await api
      .post(`${path}/departments`)
      .send({ name: '', services: null })
      .expect(400);
    await api
      .put(`${path}/departments/abc`)
      .send({ name: 'x', services: null })
      .expect(400);
    await api.post(`${path}/doctors`).send({ doctorId: anId }).expect(400);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('clinics', () => {
  const rolledBack = useRolledBack();

  async function setup(tx: Prisma.TransactionClient) {
    const tag = crypto.randomUUID();
    const account = (role: Role, lastName: string) => ({
      email: `${crypto.randomUUID()}@test.invalid`,
      passwordHash: 'x',
      firstName: 'Test',
      lastName,
      roles: { create: { role } },
    });
    const city = await tx.city.create({
      data: { name: tag, governorate: tag },
    });
    const specialty = await tx.specialty.create({ data: { name: tag } });
    const as = (id: string, role: Role) => startApi(tx, { id, roles: [role] });
    const newClinic = async (name: string) => {
      const clinic = await tx.clinic.create({
        data: { name, cityId: city.id, address: '1 rue Test' },
      });
      const user = await tx.user.create({
        data: {
          ...account('clinic', name),
          clinics: { create: { clinicId: clinic.id } },
        },
      });
      return { ...clinic, userId: user.id, api: await as(user.id, 'clinic') };
    };
    const newDoctor = async (
      lastName: string,
      verificationStatus: 'verified' | 'pending' = 'verified',
    ) => {
      const doctor = await tx.doctorProfile.create({
        data: {
          licenseNumber: crypto.randomUUID(),
          verificationStatus,
          specialty: { connect: { id: specialty.id } },
          city: { connect: { id: city.id } },
          user: { create: account('doctor', lastName) },
        },
      });
      return { ...doctor, api: await as(doctor.userId, 'doctor') };
    };
    const newPatient = () =>
      tx.patientProfile.create({
        data: { user: { create: account('patient', 'Secret-Patient') } },
      });
    return { city, as, newClinic, newDoctor, newPatient };
  }
  const actions = async (tx: Prisma.TransactionClient, actorId: string) =>
    (
      await tx.auditLog.findMany({
        where: { actorId },
        select: { action: true },
        orderBy: { id: 'asc' },
      })
    ).map(({ action }) => action);

  it('shows a doctor only after they accept, and lets them leave', () =>
    rolledBack(async (tx) => {
      const { newClinic, newDoctor } = await setup(tx);
      const clinic = await newClinic('Clinique Test');
      const doctor = await newDoctor('Membre');
      const page = `/clinics/${clinic.id}`;
      const visitor = await startApi(tx);

      const department = (
        await clinic.api
          .post(`${page}/departments`)
          .send({ name: 'Cardiologie', services: ' ECG ' })
          .expect(201)
      ).body;
      expect(department).toMatchObject({
        name: 'Cardiologie',
        services: 'ECG',
      });
      const invitation = { doctorId: doctor.id, departmentId: department.id };
      await clinic.api.post(`${page}/doctors`).send(invitation).expect(204);
      await clinic.api.post(`${page}/doctors`).send(invitation).expect(409);

      // Invited is not a member yet.
      expect((await visitor.get(page).expect(200)).body.doctors).toEqual([]);
      const profile = `/doctors/${doctor.id}`;
      expect((await visitor.get(profile).expect(200)).body.clinic).toBeNull();
      let own = (await doctor.api.get('/doctors/me/clinic').expect(200)).body;
      expect(own.current).toBeNull();
      expect(own.invitations).toMatchObject([
        { id: clinic.id, name: 'Clinique Test', department: 'Cardiologie' },
      ]);

      await doctor.api
        .post(`/doctors/me/clinic/${clinic.id}/accept`)
        .expect(204);
      await doctor.api
        .post(`/doctors/me/clinic/${clinic.id}/accept`)
        .expect(404);
      const shown = (await visitor.get(page).expect(200)).body;
      expect(shown.doctors).toEqual([
        {
          id: doctor.id,
          firstName: 'Test',
          lastName: 'Membre',
          photoId: null,
          specialty: expect.any(Object),
          departmentId: department.id,
        },
      ]);
      expect((await visitor.get(profile).expect(200)).body.clinic).toEqual({
        id: clinic.id,
        name: 'Clinique Test',
      });
      own = (await doctor.api.get('/doctors/me/clinic').expect(200)).body;
      expect(own).toMatchObject({
        current: { id: clinic.id },
        invitations: [],
      });

      await doctor.api.delete(`/doctors/me/clinic/${clinic.id}`).expect(204);
      await doctor.api.delete(`/doctors/me/clinic/${clinic.id}`).expect(404);
      expect((await visitor.get(page).expect(200)).body.doctors).toEqual([]);

      // Each side was told, and the trace stays.
      expect(
        await tx.notification.findMany({
          where: { userId: { in: [doctor.userId, clinic.userId] } },
          select: { userId: true, type: true, content: true },
          orderBy: { id: 'asc' },
        }),
      ).toMatchObject([
        { userId: doctor.userId, type: 'clinic_invitation' },
        { userId: clinic.userId, content: expect.stringContaining('accepté') },
        { userId: clinic.userId, content: expect.stringContaining('quitté') },
      ]);
      expect(await actions(tx, clinic.userId)).toEqual([
        'clinic_department.created',
        'clinic_doctor.invited',
      ]);
      expect(await actions(tx, doctor.userId)).toEqual([
        'clinic_doctor.accepted',
        'clinic_doctor.left',
      ]);
    }));

  it('invites and shows only verified doctors with an active account', () =>
    rolledBack(async (tx) => {
      const { newClinic, newDoctor } = await setup(tx);
      const clinic = await newClinic('Clinique Test');
      const page = `/clinics/${clinic.id}`;
      const pending = await newDoctor('Attente', 'pending');
      const doctor = await newDoctor('Membre');
      const invite = (doctorId: string) =>
        clinic.api
          .post(`${page}/doctors`)
          .send({ doctorId, departmentId: null });
      await invite(pending.id).expect(404);
      await invite(anId).expect(404);
      await tx.user.update({
        where: { id: doctor.userId },
        data: { status: 'suspended' },
      });
      await invite(doctor.id).expect(404);
      await tx.user.update({
        where: { id: doctor.userId },
        data: { status: 'active' },
      });
      await invite(doctor.id).expect(204);
      await doctor.api
        .post(`/doctors/me/clinic/${clinic.id}/accept`)
        .expect(204);

      const visitor = await startApi(tx);
      const count = async () =>
        (await visitor.get(page).expect(200)).body.doctors.length;
      expect(await count()).toBe(1);
      await tx.doctorProfile.update({
        where: { id: doctor.id },
        data: { verificationStatus: 'pending' },
      });
      expect(await count()).toBe(0);
      await tx.doctorProfile.update({
        where: { id: doctor.id },
        data: { verificationStatus: 'verified' },
      });
      await tx.user.update({
        where: { id: doctor.userId },
        data: { status: 'suspended' },
      });
      expect(await count()).toBe(0);
      const managed = await clinic.api.get(`${page}/manage`).expect(200);
      expect(managed.body.doctors).toMatchObject([
        { id: doctor.id, visible: false },
      ]);
    }));

  it('keeps a doctor in one clinic at a time', () =>
    rolledBack(async (tx) => {
      const { newClinic, newDoctor } = await setup(tx);
      const first = await newClinic('Première');
      const second = await newClinic('Seconde');
      const doctor = await newDoctor('Membre');
      for (const clinic of [first, second]) {
        await clinic.api
          .post(`/clinics/${clinic.id}/doctors`)
          .send({ doctorId: doctor.id, departmentId: null })
          .expect(204);
      }
      const accept = (id: string) =>
        doctor.api.post(`/doctors/me/clinic/${id}/accept`);
      await accept(first.id).expect(204);
      const refused = await accept(second.id).expect(409);
      expect(refused.body.message).toContain('Quittez-la');
      await doctor.api.delete(`/doctors/me/clinic/${first.id}`).expect(204);
      await accept(second.id).expect(204);
    }));

  it('lets the doctor refuse, and the clinic withdraw or remove', () =>
    rolledBack(async (tx) => {
      const { newClinic, newDoctor } = await setup(tx);
      const clinic = await newClinic('Clinique Test');
      const doctor = await newDoctor('Membre');
      const list = `/clinics/${clinic.id}/doctors`;
      const invite = () =>
        clinic.api
          .post(list)
          .send({ doctorId: doctor.id, departmentId: null })
          .expect(204);
      const accept = () =>
        doctor.api.post(`/doctors/me/clinic/${clinic.id}/accept`);

      await invite();
      await doctor.api.delete(`/doctors/me/clinic/${clinic.id}`).expect(204);
      await invite();
      await clinic.api.delete(`${list}/${doctor.id}`).expect(204);
      await accept().expect(404); // withdrawn
      await invite();
      await accept().expect(204);
      await clinic.api.delete(`${list}/${doctor.id}`).expect(204);
      await clinic.api.delete(`${list}/${doctor.id}`).expect(404);

      expect(await actions(tx, doctor.userId)).toEqual([
        'clinic_doctor.refused',
        'clinic_doctor.accepted',
      ]);
      expect(await actions(tx, clinic.userId)).toEqual([
        'clinic_doctor.invited',
        'clinic_doctor.invited',
        'clinic_doctor.withdrawn',
        'clinic_doctor.invited',
        'clinic_doctor.removed',
      ]);
      expect(
        await tx.notification.count({
          where: { userId: doctor.userId, type: 'clinic_update' },
        }),
      ).toBe(1); // only the removal
    }));

  it('keeps each clinic to its own account', () =>
    rolledBack(async (tx) => {
      const { newClinic, newDoctor } = await setup(tx);
      const mine = await newClinic('La mienne');
      const other = await newClinic('Une autre');
      const doctor = await newDoctor('Membre');
      const theirs = await tx.clinicDepartment.create({
        data: { clinicId: other.id, name: 'Urgences' },
      });
      await tx.clinicDoctor.create({
        data: { clinicId: other.id, doctorId: doctor.id },
      });
      const { api } = mine;
      const path = `/clinics/${other.id}`;
      const department = { name: 'x', services: null };
      const place = { departmentId: null };

      await api.get(`${path}/manage`).expect(404);
      await api.get(`${path}/totals`).expect(404);
      await api
        .put(`${path}/profile`)
        .send({ address: 'x', phone: null, presentation: null })
        .expect(404);
      await api.post(`${path}/departments`).send(department).expect(404);
      const one = `${path}/departments/${theirs.id}`;
      await api.put(one).send(department).expect(404);
      await api.delete(one).expect(404);
      await api
        .post(`${path}/doctors`)
        .send({ doctorId: doctor.id, ...place })
        .expect(404);
      await api.put(`${path}/doctors/${doctor.id}`).send(place).expect(404);
      await api.delete(`${path}/doctors/${doctor.id}`).expect(404);

      // Through my clinic, their department and doctor don't exist either.
      const own = `/clinics/${mine.id}`;
      await api
        .put(`${own}/departments/${theirs.id}`)
        .send(department)
        .expect(404);
      await api.delete(`${own}/departments/${theirs.id}`).expect(404);
      await api
        .post(`${own}/doctors`)
        .send({ doctorId: doctor.id, departmentId: theirs.id })
        .expect(404);
      await api.put(`${own}/doctors/${doctor.id}`).send(place).expect(404);
      expect((await api.get('/clinics/mine').expect(200)).body.clinics).toEqual(
        [expect.objectContaining({ id: mine.id })],
      );
      expect(await actions(tx, mine.userId)).toEqual([]);
    }));

  it('edits the page and the departments, whose doctors stay', () =>
    rolledBack(async (tx) => {
      const { newClinic, newDoctor } = await setup(tx);
      const clinic = await newClinic('Clinique Test');
      const doctor = await newDoctor('Membre');
      const page = `/clinics/${clinic.id}`;
      const { api } = clinic;
      await api
        .put(`${page}/profile`)
        .send({ address: '2 rue Test', phone: '', presentation: 'Bonjour' })
        .expect(200);
      const add = (name: string) =>
        api.post(`${page}/departments`).send({ name, services: null });
      const one = (await add('Cardiologie').expect(201)).body;
      await add('cardiologie').expect(409);
      const two = (await add('Pédiatrie').expect(201)).body;
      await api
        .put(`${page}/departments/${two.id}`)
        .send({ name: 'CARDIOLOGIE', services: null })
        .expect(409);
      await api
        .put(`${page}/departments/${two.id}`)
        .send({ name: 'Enfants', services: 'Vaccins' })
        .expect(200);

      await tx.clinicDoctor.create({
        data: {
          clinicId: clinic.id,
          doctorId: doctor.id,
          departmentId: one.id,
          acceptedAt: new Date(),
        },
      });
      await api
        .put(`${page}/doctors/${doctor.id}`)
        .send({ departmentId: two.id })
        .expect(204);
      await api.delete(`${page}/departments/${two.id}`).expect(204);
      const visitor = await startApi(tx);
      expect((await visitor.get(page).expect(200)).body).toMatchObject({
        address: '2 rue Test',
        phone: null,
        presentation: 'Bonjour',
        departments: [{ id: one.id }],
        doctors: [{ id: doctor.id, departmentId: null }],
      });
    }));

  it('gives the totals of this week, without a name', () =>
    rolledBack(async (tx) => {
      const { newClinic, newDoctor, newPatient } = await setup(tx);
      const clinic = await newClinic('Clinique Test');
      const doctor = await newDoctor('Secret-Doctor');
      const invited = await newDoctor('Invited');
      const patient = await newPatient();
      const department = await tx.clinicDepartment.create({
        data: { clinicId: clinic.id, name: 'Cardiologie' },
      });
      const today = tunisDate(new Date());
      const monday = startOfTunisDay(
        today,
        1 - tunisWeekday(startOfTunisDay(today)),
      );
      const at = (hours: number) => new Date(monday.getTime() + hours * HOUR);
      await tx.clinicDoctor.createMany({
        data: [
          {
            clinicId: clinic.id,
            doctorId: doctor.id,
            departmentId: department.id,
            acceptedAt: at(-48),
          },
          { clinicId: clinic.id, doctorId: invited.id },
        ],
      });
      const add = (
        hours: number,
        status: AppointmentStatus,
        doctorId = doctor.id,
      ) =>
        tx.appointment.create({
          data: {
            patientId: patient.id,
            doctorId,
            startsAt: at(hours),
            endsAt: at(hours + 0.5),
            status,
          },
        });
      await add(-0.5, 'completed'); // Sunday evening: last week
      await add(0, 'completed'); // Monday 00:00
      await add(9, 'confirmed');
      await add(10, 'cancelled');
      await add(11, 'no_show');
      await add(12, 'pending'); // not counted
      await add(13, 'rescheduled'); // not counted
      await add(7 * 24 - 0.5, 'confirmed'); // Sunday 23:30
      await add(7 * 24, 'confirmed'); // next Monday
      await add(9, 'confirmed', invited.id); // has not accepted

      const path = `/clinics/${clinic.id}/totals`;
      const totals = (await clinic.api.get(path).expect(200)).body;
      expect(totals).toEqual({
        from: tunisDate(monday),
        to: tunisDate(at(6 * 24)),
        departments: [
          {
            id: department.id,
            name: 'Cardiologie',
            confirmed: 2,
            completed: 1,
            cancelled: 1,
            missed: 1,
          },
        ],
      });
      expect(JSON.stringify(totals)).not.toContain('Secret');

      // Nothing from before the doctor joined; and a group for no department.
      await tx.clinicDoctor.update({
        where: {
          clinicId_doctorId: { clinicId: clinic.id, doctorId: doctor.id },
        },
        data: { acceptedAt: at(10.5), departmentId: null },
      });
      expect(
        (await clinic.api.get(path).expect(200)).body.departments,
      ).toMatchObject([
        { id: department.id, confirmed: 0, completed: 0 },
        { id: null, name: null, confirmed: 1, completed: 0, missed: 1 },
      ]);
    }));

  it('lets the admin create a clinic, found by city and name', () =>
    rolledBack(async (tx) => {
      const { city, as, newDoctor } = await setup(tx);
      const { userId } = await newDoctor('Admin');
      const admin = await as(userId, 'admin');
      const email = `${crypto.randomUUID()}@test.invalid`;
      const body = {
        name: 'Hôpital 100 % Test',
        kind: 'hospital',
        cityId: city.id,
        address: '1 rue Test',
        phone: '+216 71 000 000',
        user: {
          firstName: 'Test',
          lastName: 'Clinique',
          email,
          password: 'a-long-password',
        },
      };
      await admin
        .post('/clinics')
        .send({ ...body, cityId: 2_147_483_647 })
        .expect(400);
      const created = (await admin.post('/clinics').send(body).expect(201))
        .body;
      expect(JSON.stringify(created)).not.toContain('assword');
      await admin.post('/clinics').send(body).expect(409); // same email
      expect(await actions(tx, userId)).toEqual([
        'clinic.created',
        'clinic_user.created',
      ]);

      const visitor = await startApi(tx);
      const find = async (q: string) =>
        (
          await visitor
            .get('/clinics')
            .query({ q, cityId: city.id })
            .expect(200)
        ).body;
      expect(await find('hôpital 100 %')).toMatchObject({
        total: 1,
        items: [{ id: created.id, kind: 'hospital', departments: [] }],
      });
      expect((await find('100 _')).total).toBe(0);
      await visitor.get(`/clinics/${anId}`).expect(404);
    }));
});
