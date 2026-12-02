import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { aisha, coach } from '@/test/fixtures';
import { mockApi, renderAt, signedInRoutes } from '@/test/utils';

describe('authentication', () => {
  it('sends a signed-out visitor to the sign-in page', async () => {
    mockApi({});
    renderAt('/learners', { signedIn: false });
    expect(await screen.findByRole('heading', { name: 'Coach sign in' })).toBeInTheDocument();
  });

  it('signs in and lands on the dashboard', async () => {
    const user = userEvent.setup();
    mockApi({
      'POST /auth/login': { json: { accessToken: 'jwt', coach } },
      'GET /risk-queue': { json: { counts: { onTrack: 0, atRisk: 0, idle: 0 }, atRisk: [] } },
    });
    renderAt('/login', { signedIn: false });
    await user.type(screen.getByLabelText('Email'), 'meera@upskill.dev');
    await user.type(screen.getByLabelText('Password'), 'upskill123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: /Meera/ })).toBeInTheDocument();
    expect(localStorage.getItem('upskill.token')).toBe('jwt');
  });

  it("shows the server's message for a wrong password and stays on the page", async () => {
    const user = userEvent.setup();
    mockApi({
      'POST /auth/login': { status: 401, json: { message: 'Email or password is incorrect.' } },
    });
    renderAt('/login', { signedIn: false });
    await user.type(screen.getByLabelText('Email'), 'meera@upskill.dev');
    await user.type(screen.getByLabelText('Password'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.');
    expect(localStorage.getItem('upskill.token')).toBeNull();
  });

  it('validates before it calls the server', async () => {
    const user = userEvent.setup();
    const { calls } = mockApi({});
    renderAt('/login', { signedIn: false });
    await user.type(screen.getByLabelText('Email'), 'not-an-email');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a valid email');
    expect(calls).toHaveLength(0);
  });

  it('restores a saved session instead of flashing the sign-in page', async () => {
    mockApi({ ...signedInRoutes(), 'GET /students': { json: [aisha] } });
    renderAt('/learners');
    expect(await screen.findByText('Aisha Rahman')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Coach sign in' })).not.toBeInTheDocument();
  });

  it("wipes cached data on sign-out, so the next coach never sees the last one's learners", async () => {
    const user = userEvent.setup();
    mockApi({ ...signedInRoutes(), 'GET /students': { json: [aisha] } });
    const { client } = renderAt('/learners');
    await screen.findByText('Aisha Rahman');
    expect(client.getQueryCache().getAll().length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => expect(client.getQueryCache().getAll()).toHaveLength(0));
    expect(localStorage.getItem('upskill.token')).toBeNull();
    expect(await screen.findByRole('heading', { name: 'Coach sign in' })).toBeInTheDocument();
  });

  it('signs out when the server says the session has ended', async () => {
    mockApi({
      ...signedInRoutes(),
      'GET /students': {
        status: 401,
        json: { message: 'Your session has expired. Sign in again.' },
      },
    });
    renderAt('/learners');
    expect(await screen.findByRole('heading', { name: 'Coach sign in' })).toBeInTheDocument();
    expect(localStorage.getItem('upskill.token')).toBeNull();
  });
});
