import { INestApplication } from '@nestjs/common';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import request from 'supertest';
import { createApp } from '../../src/app.factory';
import { applyTestEnv } from './env';

export async function startApp(): Promise<INestApplication> {
  applyTestEnv();
  const app = await createApp({ silent: true });
  await app.init();
  return app;
}

export async function login(
  app: INestApplication,
  email: string,
  password = 'upskill123',
): Promise<string> {
  const res = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email, password })
    .expect(200);
  return res.body.accessToken as string;
}

export const MEERA = 'meera@upskill.dev'; //   Bengaluru coach, owns Aisha, Rohan and Priya
export const KARTHIK = 'karthik@upskill.dev'; // Hyderabad coach, owns nobody until a learner moves

/** Put the database back exactly as the seed leaves it. Used by specs that change data. */
export function reseed(): void {
  execSync('npx ts-node --transpile-only prisma/seed/seed.ts --literal', {
    cwd: join(__dirname, '..', '..'),
    env: process.env,
    stdio: 'pipe',
  });
}

export const api = (app: INestApplication) => request(app.getHttpServer());
export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
