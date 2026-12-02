import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { hashSync } from 'bcryptjs';
import { E2E_DATABASE_URL } from './support/env';
import { MEERA, api, bearer, login, startApp } from './support/app';

describe('authentication', () => {
  let app: INestApplication;
  const prisma = new PrismaClient({ datasourceUrl: E2E_DATABASE_URL });

  beforeAll(async () => (app = await startApp()));
  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('signs a coach in and returns their center', async () => {
    const res = await api(app)
      .post('/api/auth/login')
      .send({ email: MEERA, password: 'upskill123' })
      .expect(200);
    expect(res.body.coach).toMatchObject({
      name: 'Meera Iyer',
      center: { id: 'ctr_blr', name: 'Bengaluru' },
    });
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
  });

  it('normalises the email', async () => {
    await api(app)
      .post('/api/auth/login')
      .send({ email: '  MEERA@Upskill.dev ', password: 'upskill123' })
      .expect(200);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrong = await api(app)
      .post('/api/auth/login')
      .send({ email: MEERA, password: 'nope' })
      .expect(401);
    const unknown = await api(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@upskill.dev', password: 'nope' })
      .expect(401);
    expect(wrong.body.message).toBe(unknown.body.message);
  });

  it('rejects a malformed body with per-field detail', async () => {
    const res = await api(app).post('/api/auth/login').send({ email: 'x' }).expect(400);
    expect(res.body.details.map((d: { path: string }) => d.path).sort()).toEqual([
      'email',
      'password',
    ]);
  });

  it('protects every route except login and health', async () => {
    for (const path of ['/api/students', '/api/students/s1', '/api/risk-queue', '/api/auth/me']) {
      await api(app).get(path).expect(401);
    }
  });

  it('rejects a tampered token', async () => {
    const token = await login(app, MEERA);
    await api(app)
      .get('/api/auth/me')
      .set(bearer(`${token}x`))
      .expect(401);
    await api(app).get('/api/auth/me').set('Authorization', 'Basic abc').expect(401);
  });

  it('cuts access the moment a coach is removed, not when the token expires', async () => {
    await prisma.coach.create({
      data: {
        id: 'coach_temp',
        centerId: 'ctr_blr',
        email: 'temp@upskill.dev',
        name: 'Temp',
        passwordHash: hashSync('pw', 4),
      },
    });
    const token = await login(app, 'temp@upskill.dev', 'pw');
    await api(app).get('/api/auth/me').set(bearer(token)).expect(200);

    await prisma.coach.delete({ where: { id: 'coach_temp' } });
    await api(app).get('/api/auth/me').set(bearer(token)).expect(401);
  });
});
