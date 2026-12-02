import { INestApplication } from '@nestjs/common';
import { api, startApp } from './support/app';

describe('GET /api', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await startApp()));
  afterAll(() => app.close());

  it('answers at the base URL instead of "not found", without a token', async () => {
    const res = await api(app).get('/api').expect(200);
    expect(res.body).toMatchObject({
      name: 'Upskill API',
      status: 'running',
      health: '/api/health',
    });
    expect(typeof res.body.version).toBe('string');
  });
});

describe('GET /api/health', () => {
  let app: INestApplication;
  beforeAll(async () => (app = await startApp()));
  afterAll(() => app.close());

  it('is public and reports the database as up', async () => {
    const res = await api(app).get('/api/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', checks: { database: 'up' } });
    expect(typeof res.body.version).toBe('string');
    expect(res.body.uptimeSeconds).toBeGreaterThanOrEqual(0);
  });

  it('sets security headers', async () => {
    const res = await api(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
