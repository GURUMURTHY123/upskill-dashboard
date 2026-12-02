import { validateEnv } from './env';

const base = { DATABASE_URL: 'postgresql://x', JWT_SECRET: 'a-sufficiently-long-secret' };

describe('validateEnv', () => {
  it('accepts a minimal valid config and applies defaults', () => {
    const env = validateEnv(base);
    expect(env.PORT).toBe(4400);
    expect(env.NODE_ENV).toBe('development');
    expect(env.CORS_ORIGIN).toBe('http://localhost:5173');
    expect(env.APP_NOW).toBeUndefined();
  });

  it('coerces PORT from a string', () =>
    expect(validateEnv({ ...base, PORT: '5000' }).PORT).toBe(5000));

  it('names every missing variable in one error', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL[\s\S]*JWT_SECRET/);
  });

  it('rejects a short JWT secret', () => {
    expect(() => validateEnv({ ...base, JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });

  it('demands a longer secret in production', () => {
    expect(() =>
      validateEnv({ ...base, JWT_SECRET: 'sixteen-chars-ok!', NODE_ENV: 'production' }),
    ).toThrow(/32 characters/);
    expect(() =>
      validateEnv({ ...base, NODE_ENV: 'production', JWT_SECRET: 'x'.repeat(32) }),
    ).not.toThrow();
  });

  it('treats an empty APP_NOW as unset', () =>
    expect(validateEnv({ ...base, APP_NOW: '' }).APP_NOW).toBeUndefined());
  it('keeps a valid APP_NOW', () =>
    expect(validateEnv({ ...base, APP_NOW: '2026-10-06T10:00:00+05:30' }).APP_NOW).toBe(
      '2026-10-06T10:00:00+05:30',
    ));
  it('rejects a malformed APP_NOW', () =>
    expect(() => validateEnv({ ...base, APP_NOW: 'yesterday' })).toThrow(/APP_NOW/));
});
