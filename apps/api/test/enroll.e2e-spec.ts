import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { E2E_DATABASE_URL } from './support/env';
import { MEERA, api, bearer, login, reseed, startApp } from './support/app';

describe('enrol', () => {
  let app: INestApplication;
  let auth: { Authorization: string };
  const prisma = new PrismaClient({ datasourceUrl: E2E_DATABASE_URL });

  beforeAll(async () => {
    reseed();
    app = await startApp();
    auth = bearer(await login(app, MEERA));
  });
  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
    reseed();
  });

  const enroll = (student: string, courseId: string) =>
    api(app).post(`/api/students/${student}/enrollments`).set(auth).send({ courseId });

  it('enrols a learner in a course with no prerequisites and returns the new row', async () => {
    const res = await enroll('s3', 'c1').expect(201);
    expect(res.body).toMatchObject({
      courseId: 'c1',
      title: 'Web Foundations',
      percent: 0,
      completedLessons: 0,
      totalLessons: 12,
      status: 'on-track',
    });
  });

  it('shows up everywhere the UI reads from, so the screen can refresh', async () => {
    const courses = (await api(app).get('/api/students/s3/courses').set(auth).expect(200)).body;
    expect(courses.map((c: { courseId: string }) => c.courseId)).toEqual(['c6', 'c1']);

    const available = (
      await api(app).get('/api/students/s3/courses/available').set(auth).expect(200)
    ).body;
    expect(available.map((c: { courseId: string }) => c.courseId)).not.toContain('c1');

    const summary = (await api(app).get('/api/students/s3').set(auth).expect(200)).body;
    expect(summary.enrolledCourseCount).toBe(2);
  });

  it('refuses to enrol twice', async () => {
    const res = await enroll('s3', 'c1').expect(409);
    expect(res.body.message).toBe('Already enrolled in Web Foundations.');
  });

  it('refuses a course whose prerequisites are not complete, and names them', async () => {
    const res = await enroll('s3', 'c5').expect(422);
    expect(res.body.message).toBe('Not eligible yet. Complete SQL Fundamentals first.');
  });

  it('rejects an unknown course and an empty body', async () => {
    await enroll('s3', 'nope').expect(404);
    await api(app).post('/api/students/s3/enrollments').set(auth).send({}).expect(400);
  });

  it('survives a double-submit: exactly one of two simultaneous requests wins', async () => {
    const results = await Promise.all([enroll('s3', 'c4'), enroll('s3', 'c4')]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    const courses = (await api(app).get('/api/students/s3/courses').set(auth)).body;
    expect(courses.filter((c: { courseId: string }) => c.courseId === 'c4')).toHaveLength(1);
  });

  it('unlocks a course only when its prerequisite is 100% complete, even though 90% already earns the skill', async () => {
    // s3 is enrolled in SQL Fundamentals (10 lessons) from the double-submit test above.
    const enrollment = await prisma.enrollment.findUniqueOrThrow({
      where: { studentId_courseId: { studentId: 's3', courseId: 'c4' } },
    });
    const complete = (position: number) =>
      prisma.lessonCompletion.create({
        data: {
          enrollmentId: enrollment.id,
          courseId: 'c4',
          lessonId: `c4-l${position}`,
          completedAt: new Date('2026-10-05T10:00:00+05:30'),
        },
      });

    for (let i = 1; i <= 9; i++) await complete(i);

    // 9/10 = 90%: the SQL skill is earned (>= 80%) ...
    const summary = (await api(app).get('/api/students/s3').set(auth).expect(200)).body;
    expect(summary.earnedSkills.map((e: { slug: string }) => e.slug)).toContain('sql');
    // ... but Building Dashboards is still locked, because its prerequisite is not complete.
    const blocked = await enroll('s3', 'c5').expect(422);
    expect(blocked.body.message).toBe('Not eligible yet. Complete SQL Fundamentals first.');

    await complete(10); // 10/10 = 100%
    const ok = await enroll('s3', 'c5').expect(201);
    expect(ok.body).toMatchObject({ courseId: 'c5', prerequisitesMet: true });
  });
});
