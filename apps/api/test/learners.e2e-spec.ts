import { INestApplication } from '@nestjs/common';
import { MEERA, api, bearer, login, startApp } from './support/app';

/**
 * Read-only: runs against the seed pinned to 6 Oct 2026, 10:00 IST, so every number is exact.
 */
describe('learners, courses, recommendations and path to goal', () => {
  let app: INestApplication;
  let auth: { Authorization: string };

  beforeAll(async () => {
    app = await startApp();
    auth = bearer(await login(app, MEERA));
  });
  afterAll(() => app.close());

  describe('student picker', () => {
    it('lists the three seeded learners with goals, earned skills and active days', async () => {
      const { body } = await api(app).get('/api/students').set(auth).expect(200);
      const by = Object.fromEntries(body.map((s: { name: string }) => [s.name, s]));
      expect(Object.keys(by).sort()).toEqual(['Aisha Rahman', 'Priya Nair', 'Rohan Mehta']);

      expect(by['Aisha Rahman'].goals.map((g: { name: string }) => g.name)).toEqual([
        'Frontend',
        'React',
      ]);
      expect(by['Aisha Rahman'].earnedSkills.map((e: { name: string }) => e.name)).toEqual([
        'CSS',
        'Frontend',
        'HTML',
        'JavaScript',
      ]);
      expect(by['Aisha Rahman'].activeDaysLast7).toBe(6);
      expect(by['Aisha Rahman'].activity.map((b: { count: number }) => b.count)).toEqual([
        1, 1, 1, 1, 1, 1, 0,
      ]);

      expect(by['Priya Nair'].activeDaysLast7).toBe(2);
      expect(by['Priya Nair'].earnedSkills).toEqual([]);
      expect(by['Rohan Mehta'].activeDaysLast7).toBe(0);
      expect(by['Rohan Mehta'].earnedSkills.map((e: { name: string }) => e.name)).toEqual([
        'Data',
        'SQL',
      ]);
    });

    it('rolls each learner up to on-track or at-risk', async () => {
      const { body } = await api(app).get('/api/students').set(auth).expect(200);
      const status = Object.fromEntries(
        body.map((s: { id: string; status: string }) => [s.id, s.status]),
      );
      expect(status).toEqual({ s1: 'on-track', s2: 'at-risk', s3: 'on-track' });
    });

    it('buckets activity in the center timezone', async () => {
      const { body } = await api(app).get('/api/students/s1').set(auth).expect(200);
      expect(body.activity.map((b: { date: string }) => b.date)).toEqual([
        '2026-09-30',
        '2026-10-01',
        '2026-10-02',
        '2026-10-03',
        '2026-10-04',
        '2026-10-05',
        '2026-10-06',
      ]);
    });
  });

  describe('my courses', () => {
    it('shows percent complete, status and the prerequisite gap for Aisha', async () => {
      const { body } = await api(app).get('/api/students/s1/courses').set(auth).expect(200);
      expect(
        body.map((c: { courseId: string; percent: number; status: string }) => [
          c.courseId,
          c.percent,
          c.status,
        ]),
      ).toEqual([
        ['c1', 100, 'completed'],
        ['c2', 83, 'on-track'],
        ['c3', 25, 'on-track'],
      ]);
      const react = body.find((c: { courseId: string }) => c.courseId === 'c3');
      expect(react.prerequisitesMet).toBe(false);
    });

    it('marks Rohan at-risk after 7 quiet days', async () => {
      const { body } = await api(app).get('/api/students/s2/courses').set(auth).expect(200);
      const dash = body.find((c: { courseId: string }) => c.courseId === 'c5');
      expect(dash).toMatchObject({ status: 'at-risk', daysInactive: 7, percent: 25 });
    });

    it('keeps Priya on-track at 2.5 days quiet (the 3-day line is "more than")', async () => {
      const { body } = await api(app).get('/api/students/s3/courses').set(auth).expect(200);
      expect(body[0]).toMatchObject({
        courseId: 'c6',
        status: 'on-track',
        daysInactive: 2,
        percent: 50,
      });
    });

    it('lists what can be enrolled in, eligible first', async () => {
      const { body } = await api(app)
        .get('/api/students/s1/courses/available')
        .set(auth)
        .expect(200);
      expect(
        body.map((c: { courseId: string; eligible: boolean }) => [c.courseId, c.eligible]),
      ).toEqual([
        ['c4', true],
        ['c6', true],
        ['c5', false],
      ]);
    });
  });

  describe('recommend next', () => {
    const reco = async (id: string) =>
      (await api(app).get(`/api/students/${id}/recommendation`).set(auth).expect(200)).body
        .recommendation;

    it('Aisha: finish JavaScript Essentials to unlock React Basics', async () => {
      const r = await reco('s1');
      expect(r).toMatchObject({
        courseId: 'c2',
        kind: 'unlock',
        goal: 'react',
        enrolled: true,
        remainingLessons: 2,
      });
      expect(r.target).toEqual({ courseId: 'c3', title: 'React Basics' });
      expect(r.reason).toBe(
        'Finish JavaScript Essentials (2 lessons left) to unlock React Basics, which teaches React, one of your goals.',
      );
    });
    it('Rohan: continue Building Dashboards', async () => {
      expect(await reco('s2')).toMatchObject({
        courseId: 'c5',
        kind: 'continue',
        remainingLessons: 9,
      });
    });
    it('Priya: continue User Research 101', async () => {
      expect(await reco('s3')).toMatchObject({
        courseId: 'c6',
        kind: 'continue',
        remainingLessons: 5,
      });
    });
  });

  describe('path to goal', () => {
    it('lays out the React route with a state per step', async () => {
      const { body } = await api(app).get('/api/students/s1/path').set(auth).expect(200);
      const react = body.find((p: { skill: string }) => p.skill === 'react');
      expect(react.earned).toBe(false);
      expect(
        react.nodes.map((n: { courseId: string; state: string }) => [n.courseId, n.state]),
      ).toEqual([
        ['c1', 'completed'],
        ['c2', 'in-progress'],
        ['c3', 'locked'],
      ]);
      expect(body.find((p: { skill: string }) => p.skill === 'frontend').earned).toBe(true);
    });
  });

  describe('coach at-risk queue', () => {
    it('lists only the at-risk learner, with counts for everyone', async () => {
      const { body } = await api(app).get('/api/risk-queue').set(auth).expect(200);
      expect(body.counts).toEqual({ onTrack: 2, atRisk: 1, idle: 0 });
      expect(body.atRisk).toHaveLength(1);
      expect(body.atRisk[0]).toMatchObject({
        daysInactive: 7,
        stalledCourse: { courseId: 'c5', title: 'Building Dashboards', percent: 25 },
        reason: 'No activity in Building Dashboards for 7 days; 25% complete.',
      });
      expect(body.atRisk[0].learner.id).toBe('s2');
      expect(body.atRisk[0].lastCheckIn.note).toMatch(/Nudged Rohan/);
    });
  });
});
