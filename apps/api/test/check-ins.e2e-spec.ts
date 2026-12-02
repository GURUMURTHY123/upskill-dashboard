import { INestApplication } from '@nestjs/common';
import { MEERA, api, bearer, login, reseed, startApp } from './support/app';

describe('coach check-ins', () => {
  let app: INestApplication;
  let auth: { Authorization: string };

  beforeAll(async () => {
    reseed();
    app = await startApp();
    auth = bearer(await login(app, MEERA));
  });
  afterAll(async () => {
    await app.close();
    reseed();
  });

  it('starts with the one seeded example entry', async () => {
    const { body } = await api(app).get('/api/students/s2/check-ins').set(auth).expect(200);
    expect(body).toHaveLength(1);
    expect(body[0]).toMatchObject({ kind: 'nudge', coach: { name: 'Meera Iyer' } });
  });

  it('records a note and returns it newest first', async () => {
    const created = await api(app)
      .post('/api/students/s2/check-ins')
      .set(auth)
      .send({ kind: 'call', note: '  Called Rohan. Rebooked for Thursday.  ' })
      .expect(201);
    expect(created.body).toMatchObject({
      kind: 'call',
      note: 'Called Rohan. Rebooked for Thursday.',
      studentId: 's2',
    });

    const list = (await api(app).get('/api/students/s2/check-ins').set(auth)).body;
    expect(list.map((c: { kind: string }) => c.kind)).toEqual(['call', 'nudge']);
  });

  it('defaults the kind to a note', async () => {
    const { body } = await api(app)
      .post('/api/students/s1/check-ins')
      .set(auth)
      .send({ note: 'Great week.' })
      .expect(201);
    expect(body.kind).toBe('note');
  });

  it('rejects a blank or oversized note', async () => {
    await api(app).post('/api/students/s2/check-ins').set(auth).send({ note: '   ' }).expect(400);
    await api(app)
      .post('/api/students/s2/check-ins')
      .set(auth)
      .send({ note: 'x'.repeat(1001) })
      .expect(400);
    await api(app)
      .post('/api/students/s2/check-ins')
      .set(auth)
      .send({ kind: 'email', note: 'hi' })
      .expect(400);
  });

  it('surfaces the latest note in the at-risk queue', async () => {
    const { body } = await api(app).get('/api/risk-queue').set(auth).expect(200);
    expect(body.atRisk[0].lastCheckIn).toMatchObject({ kind: 'call', coachName: 'Meera Iyer' });
  });
});
