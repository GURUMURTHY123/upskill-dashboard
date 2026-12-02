import type { ZodType, ZodTypeDef } from 'zod';

const TOKEN_KEY = 'upskill.token';

/**
 * Where the API lives. By default it is same-origin `/api`: the Vite dev server proxies it
 * in development, and a reverse proxy (or the host's rewrite rules) does in production. If the API is on
 * a different host, set VITE_API_BASE_URL when building, e.g. https://api.example.com/api
 */
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

/** localStorage can throw (private mode, blocked storage), so every access is guarded. */
export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string): void {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* the session just will not survive a reload */
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* nothing to clear */
    }
  },
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: Array<{ path: string; message: string }>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let onUnauthorized: (() => void) | null = null;
/** Registered once by the auth provider: what to do when the server says the session is over. */
export const setUnauthorizedHandler = (handler: (() => void) | null): void => {
  onUnauthorized = handler;
};

interface Options<T> {
  method?: 'GET' | 'POST';
  body?: unknown;
  /** Every response is checked against the contract the API promises. */
  schema: ZodType<T, ZodTypeDef, unknown>;
  signal?: AbortSignal;
}

/**
 * React StrictMode can briefly unsubscribe a query during its development-only mount check.
 * Keep that request alive in development so the remount can reuse it; production still aborts
 * requests normally when their query is no longer observed.
 */
export function getQueryAbortSignal(context: {
  readonly signal: AbortSignal;
}): AbortSignal | undefined {
  return import.meta.env.PROD ? context.signal : undefined;
}

export async function apiFetch<T>(
  path: string,
  { method = 'GET', body, schema, signal }: Options<T>,
): Promise<T> {
  const token = tokenStore.get();
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      message?: string;
      details?: ApiError['details'];
    } | null;
    // A 401 anywhere but the sign-in form means the session ended.
    if (response.status === 401 && path !== '/auth/login') onUnauthorized?.();
    throw new ApiError(
      payload?.message ?? `Request failed (${response.status}).`,
      response.status,
      payload?.details,
    );
  }

  const data: unknown = await response.json();
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    if (import.meta.env.DEV)
      console.error('Response did not match the contract', parsed.error.issues);
    throw new ApiError('The server sent an unexpected response.', 502);
  }
  return parsed.data;
}

/** Turns any thrown value into a sentence for a person. */
export const errorMessage = (error: unknown): string =>
  error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
