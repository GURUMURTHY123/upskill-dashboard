/** The pinned instant the e2e seed describes: 6 Oct 2026, 10:00 IST. */
export const NOW = '2026-10-06T10:00:00+05:30';

// A separate database, so running the suite never wipes the data you demo with.
export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ??
  'postgresql://upskill:upskill@localhost:5438/upskill_test?schema=public';

export const ADMIN_DATABASE_URL = E2E_DATABASE_URL.replace(/\/[^/?]+(\?|$)/, '/postgres$1');

export function applyTestEnv(): void {
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = E2E_DATABASE_URL;
  process.env.JWT_SECRET = 'e2e-secret-e2e-secret-e2e-secret';
  process.env.APP_NOW = NOW;
  process.env.CORS_ORIGIN = 'http://localhost:5173';
}
