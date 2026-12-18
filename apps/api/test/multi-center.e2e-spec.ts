import { INestApplication } from '@nestjs/common';
import { KARTHIK, MEERA, api, bearer, login, reseed, startApp } from './support/app';

/**
 * The multi-center rules from the brief:
 *   - a coach sees only their center
 *   - a learner can move, and keeps everything they earned
 */
describe('multi-center', () => {
  let app: INestApplication;
  let meera: { Authorization: string };
  let karthik: { Authorization: string };

  beforeAll(async () => {
    reseed();
    app = await startApp();
    meera = bearer(await login(app, MEERA));
    karthik = bearer(await login(app, KARTHIK));
  });
  afterAll(async () => {
    await app.close();
    reseed();
  });

  describe('a coach sees only their center', () => {
    it("Hyderabad's picker is empty: nobody lives there yet", async () => {
      expect((await api(app).get('/api/students').set(karthik).expect(200)).body).toEqual([]);
    });

    it("Hyderabad's queue is empty too", async () => {
      const { body } = await api(app).get('/api/risk-queue').set(karthik).expect(200);
      expect(body).toMatchObject({ counts: { onTrack: 0, atRisk: 0, idle: 0 }, atRisk: [] });
    });

    it('every learner route returns 404 for a learner in another center', async () => {
      for (const id of ['s1', 's2', 's3']) {
        for (const path of [
          '',
          '/courses',
          '/courses/available',
          '/recommendation',
          '/path',
          '/check-ins',
        ]) {
          await api(app).get(`/api/students/${id}${path}`).set(karthik).expect(404);
        }
      }
    });

    it('404, not 403, so the API does not confirm the learner exists', async () => {
      const real = await api(app).get('/api/students/s1').set(karthik);
      const fake = await api(app).get('/api/students/does-not-exist').set(karthik);
      expect(real.status).toBe(fake.status);
      expect(real.body.message).toBe(fake.body.message);
    });

    it('cannot write to another center: enrol, check in, or transfer', async () => {
      await api(app)
        .post('/api/students/s1/enrollments')
        .set(karthik)
        .send({ courseId: 'c6' })
        .expect(404);
      await api(app)
        .post('/api/students/s1/check-ins')
        .set(karthik)
        .send({ note: 'hi' })
        .expect(404);
      await api(app)
        .post('/api/students/s1/transfer')
        .set(karthik)
        .send({ toCenterId: 'ctr_hyd' })
        .expect(404);
      // ...and nothing changed for Meera.
      expect((await api(app).get('/api/students/s1/courses').set(meera)).body).toHaveLength(3);
    });
  });

  describe('the centers a learner can be moved to', () => {
    it('lists every center for a signed-in coach, and nobody else', async () => {
      const { body } = await api(app).get('/api/centers').set(meera).expect(200);
      expect(body).toEqual([
        { id: 'ctr_blr', name: 'Bengaluru', timezone: 'Asia/Kolkata' },
        { id: 'ctr_hyd', name: 'Hyderabad', timezone: 'Asia/Kolkata' },
      ]);
      await api(app).get('/api/centers').expect(401);
    });
  });

  describe('a learner can move', () => {
    beforeAll(async () => {
      await api(app)
        .post('/api/students/s2/check-ins')
        .set(meera)
        .send({ note: 'Bengaluru-only note.' })
        .expect(201);
    });

    it('moves Rohan from Bengaluru to Hyderabad', async () => {
      const res = await api(app)
        .post('/api/students/s2/transfer')
        .set(meera)
        .send({ toCenterId: 'ctr_hyd' })
        .expect(200);
      expect(res.body).toMatchObject({
        studentId: 's2',
        fromCenterId: 'ctr_blr',
        toCenterId: 'ctr_hyd',
        toCenterName: 'Hyderabad',
      });
    });

    it('the old coach loses sight of him immediately', async () => {
      await api(app).get('/api/students/s2').set(meera).expect(404);
      const names = (await api(app).get('/api/students').set(meera)).body.map(
        (s: { name: string }) => s.name,
      );
      expect(names).toEqual(['Aisha Rahman', 'Priya Nair']);
    });

    it('the new coach sees him, and he is still at-risk with the same progress', async () => {
      const list = (await api(app).get('/api/students').set(karthik).expect(200)).body;
      expect(list.map((s: { id: string }) => s.id)).toEqual(['s2']);
      expect(list[0].status).toBe('at-risk');

      const courses = (await api(app).get('/api/students/s2/courses').set(karthik).expect(200))
        .body;
      expect(
        courses.map((c: { courseId: string; percent: number }) => [c.courseId, c.percent]),
      ).toEqual([
        ['c4', 100],
        ['c5', 25],
      ]);
      expect(list[0].earnedSkills.map((e: { name: string }) => e.name)).toEqual(['Data', 'SQL']);
    });

    it('the new coach is told where he came from; learners who never moved say nothing', async () => {
      const rohan = (await api(app).get('/api/students/s2').set(karthik).expect(200)).body;
      expect(rohan.movedFrom).toEqual({ centerName: 'Bengaluru', movedAt: expect.any(String) });
      const list = (await api(app).get('/api/students').set(karthik)).body;
      expect(list[0].movedFrom.centerName).toBe('Bengaluru');
      for (const learner of (await api(app).get('/api/students').set(meera)).body)
        expect(learner.movedFrom).toBeNull();
    });

    it("he appears in the new center's queue, not the old one", async () => {
      expect(
        (await api(app).get('/api/risk-queue').set(karthik)).body.atRisk.map(
          (i: { learner: { id: string } }) => i.learner.id,
        ),
      ).toEqual(['s2']);
      expect((await api(app).get('/api/risk-queue').set(meera)).body.atRisk).toEqual([]);
    });

    it('coaching notes stay with the center that wrote them', async () => {
      expect(
        (await api(app).get('/api/students/s2/check-ins').set(karthik).expect(200)).body,
      ).toEqual([]);
      const { body } = await api(app).get('/api/risk-queue').set(karthik);
      expect(body.atRisk[0].lastCheckIn).toBeNull();
    });

    it('the new coach can enrol him', async () => {
      await api(app)
        .post('/api/students/s2/enrollments')
        .set(karthik)
        .send({ courseId: 'c6' })
        .expect(201);
    });

    it('cannot be moved to the center he is already in, or one that does not exist', async () => {
      await api(app)
        .post('/api/students/s2/transfer')
        .set(karthik)
        .send({ toCenterId: 'ctr_hyd' })
        .expect(409);
      await api(app)
        .post('/api/students/s2/transfer')
        .set(karthik)
        .send({ toCenterId: 'ctr_nowhere' })
        .expect(404);
    });
  });

  describe('two transfers at once', () => {
    beforeAll(() => reseed());

    it('leaves the learner in exactly one center, and one request loses cleanly', async () => {
      const move = () =>
        api(app).post('/api/students/s3/transfer').set(meera).send({ toCenterId: 'ctr_hyd' });
      const results = await Promise.all([move(), move()]);

      // The partial unique index allows only one open membership, so the loser fails with a
      // conflict instead of leaving the learner in two centers or in none.
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      const loser = results.find((r) => r.status === 409)!;
      expect(loser.body.message).toBe('This learner has already been moved to another center.');

      const open = (await api(app).get('/api/students').set(karthik).expect(200)).body.map(
        (s: { id: string }) => s.id,
      );
      expect(open).toContain('s3');
      expect(
        (await api(app).get('/api/students').set(meera).expect(200)).body.map(
          (s: { id: string }) => s.id,
        ),
      ).not.toContain('s3');
    });
  });
});
