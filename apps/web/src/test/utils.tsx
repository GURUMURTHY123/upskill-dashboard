import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { AppProviders, AppRoutes } from '@/App';
import { createQueryClient } from '@/lib/query-client';
import { coach } from './fixtures';

export interface Reply {
  status?: number;
  json: unknown;
}
export type Route = Reply | ((request: { body: unknown }) => Reply | Promise<Reply>);

/** Replace fetch with an in-memory API. Unmocked requests fail loudly, so a test never silently misses a call. */
export function mockApi(routes: Record<string, Route>) {
  const calls: Array<{ key: string; body: unknown }> = [];
  const impl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${String(input).replace(/^\/api/, '')}`;
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ key, body });
    const route = routes[key];
    if (!route)
      return new Response(JSON.stringify({ message: `No mock for ${key}` }), { status: 500 });
    const reply = typeof route === 'function' ? await route({ body }) : route;
    return new Response(JSON.stringify(reply.json), {
      status: reply.status ?? 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', impl);
  return { calls, impl };
}

/** Render the real app at a path, signed in as Meera, with retries off so failures show immediately. */
export function renderAt(path: string, { signedIn = true }: { signedIn?: boolean } = {}) {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false, staleTime: 0, gcTime: 0 } });
  if (signedIn) localStorage.setItem('upskill.token', 'test-token');
  const view = render(
    <AppProviders client={client}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
  return { client, ...view };
}

export const signedInRoutes = (): Record<string, Route> => ({ 'GET /auth/me': { json: coach } });
