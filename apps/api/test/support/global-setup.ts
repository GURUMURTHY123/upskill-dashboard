import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { ADMIN_DATABASE_URL, E2E_DATABASE_URL, applyTestEnv } from './env';

const apiRoot = join(__dirname, '..', '..');

/** Creates the test database if needed, brings it to the current schema, and seeds it once. */
export default async function globalSetup(): Promise<void> {
  applyTestEnv();
  const dbName = new URL(E2E_DATABASE_URL).pathname.slice(1);

  const admin = new PrismaClient({ datasourceUrl: ADMIN_DATABASE_URL });
  try {
    const rows = await admin.$queryRaw<
      Array<{ exists: boolean }>
    >`SELECT EXISTS (SELECT 1 FROM pg_database WHERE datname = ${dbName})`;
    if (!rows[0]?.exists) await admin.$executeRawUnsafe(`CREATE DATABASE "${dbName}"`);
  } finally {
    await admin.$disconnect();
  }

  const env = { ...process.env, DATABASE_URL: E2E_DATABASE_URL };
  execSync('npx prisma migrate deploy', { cwd: apiRoot, env, stdio: 'pipe' });
  execSync('npx ts-node --transpile-only prisma/seed/seed.ts --literal', {
    cwd: apiRoot,
    env,
    stdio: 'pipe',
  });
}
