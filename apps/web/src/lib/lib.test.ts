import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError, apiFetch, getQueryAbortSignal, setUnauthorizedHandler, tokenStore } from './api';
import { greeting, inactivityLabel, initials, pluralize, weekdayShort } from './format';
import { mockApi } from '@/test/utils';

describe('format', () => {
  it('initials', () => {
    expect(initials('Aisha Rahman')).toBe('AR');
    expect(initials('  priya   nair  ')).toBe('PN');
    expect(initials('Cher')).toBe('C');
  });
  it('pluralize', () => {
    expect(pluralize(1, 'day')).toBe('1 day');
    expect(pluralize(0, 'day')).toBe('0 days');
    expect(pluralize(2, 'lesson')).toBe('2 lessons');
  });
  it('inactivityLabel', () => {
    expect(inactivityLabel(0)).toBe('Active in the last day');
    expect(inactivityLabel(1)).toBe('1 day inactive');
    expect(inactivityLabel(7)).toBe('7 days inactive');
  });
  it('weekdayShort is timezone-proof', () => {
    expect(weekdayShort('2026-10-04')).toBe('Sun');
    expect(weekdayShort('2026-10-06')).toBe('Tue');
  });
  it('greeting', () => {
    expect(greeting(8)).toBe('Good morning');
    expect(greeting(13)).toBe('Good afternoon');
    expect(greeting(20)).toBe('Good evening');
  });
});

describe('apiFetch', () => {
  afterEach(() => setUnauthorizedHandler(null));
  const schema = z.object({ ok: z.boolean() });

  it('sends the bearer token and parses the response against the contract', async () => {
    tokenStore.set('abc');
    const { impl } = mockApi({ 'GET /ping': { json: { ok: true } } });
    await expect(apiFetch('/ping', { schema })).resolves.toEqual({ ok: true });
    expect((impl.mock.calls[0]![1]!.headers as Record<string, string>).Authorization).toBe(
      'Bearer abc',
    );
  });

  it('turns a server error into an ApiError carrying the server message', async () => {
    mockApi({ 'GET /x': { status: 422, json: { message: 'Not eligible yet.' } } });
    await expect(apiFetch('/x', { schema })).rejects.toMatchObject({
      name: 'ApiError',
      status: 422,
      message: 'Not eligible yet.',
    });
  });

  it('says so plainly when the network is down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(apiFetch('/x', { schema })).rejects.toMatchObject({
      status: 0,
      message: expect.stringMatching(/Could not reach the server/),
    });
  });

  it('rejects a response that breaks the contract instead of passing bad data into the UI', async () => {
    mockApi({ 'GET /x': { json: { ok: 'yes' } } });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(apiFetch('/x', { schema })).rejects.toMatchObject({ status: 502 });
  });

  it('ends the session on a 401, except from the sign-in form itself', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    mockApi({
      'GET /students': { status: 401, json: { message: 'expired' } },
      'POST /auth/login': { status: 401, json: { message: 'bad password' } },
    });
    await expect(apiFetch('/students', { schema })).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalledTimes(1);
    await expect(
      apiFetch('/auth/login', { method: 'POST', body: {}, schema }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalledTimes(1); // a wrong password is not a dead session
  });
});

describe('getQueryAbortSignal', () => {
  it('does not consume TanStack Query cancellation signals in development', () => {
    vi.stubEnv('PROD', false);
    const context = {
      get signal(): AbortSignal {
        throw new Error('The development path must not read signal');
      },
    };

    expect(getQueryAbortSignal(context)).toBeUndefined();
  });

  it('passes query cancellation signals through in production', () => {
    vi.stubEnv('PROD', true);
    const signal = new AbortController().signal;

    expect(getQueryAbortSignal({ signal })).toBe(signal);
  });
});
