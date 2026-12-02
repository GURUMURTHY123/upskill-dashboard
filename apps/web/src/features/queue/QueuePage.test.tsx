import { screen, within } from '@testing-library/react';
import type { RiskQueue } from '@upskill/contracts';
import { describe, expect, it } from 'vitest';
import { checkIn, rohan } from '@/test/fixtures';
import { mockApi, renderAt, signedInRoutes } from '@/test/utils';

const queue = (over: Partial<RiskQueue> = {}): RiskQueue => ({
  counts: { onTrack: 2, atRisk: 1, idle: 0 },
  atRisk: [
    {
      learner: rohan,
      daysInactive: 7,
      stalledCourse: { courseId: 'c5', title: 'Building Dashboards', percent: 25 },
      reason: 'No activity in Building Dashboards for 7 days; 25% complete.',
      lastCheckIn: {
        note: checkIn.note,
        kind: 'nudge',
        createdAt: checkIn.createdAt,
        coachName: 'Meera Iyer',
      },
    },
  ],
  ...over,
});

describe('coach dashboard', () => {
  it('lists who needs attention with the reason, the days quiet and the last note', async () => {
    mockApi({ ...signedInRoutes(), 'GET /risk-queue': { json: queue() } });
    renderAt('/');

    expect(await screen.findByRole('heading', { name: /Meera/ })).toBeInTheDocument();
    const row = within(await screen.findByRole('listitem'));
    expect(row.getByText('Rohan Mehta')).toBeInTheDocument();
    expect(
      row.getByText('No activity in Building Dashboards for 7 days; 25% complete.'),
    ).toBeInTheDocument();
    expect(row.getByText('7 days quiet')).toBeInTheDocument();
    expect(row.getByText(/Nudged Rohan to pick Dashboards back up/)).toBeInTheDocument();
    expect(row.getByRole('link', { name: /Check in/ })).toHaveAttribute(
      'href',
      '/learners/s2?focus=check-in',
    );
  });

  it('shows the counts for everyone, not just the at-risk', async () => {
    mockApi({ ...signedInRoutes(), 'GET /risk-queue': { json: queue() } });
    renderAt('/');
    expect(await screen.findByText('At risk')).toBeInTheDocument();
    expect(screen.getByText('On track')).toBeInTheDocument();
    expect(screen.getByText('Not started')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /At risk: 1 learners/ })).toHaveAttribute(
      'href',
      '/learners?status=at-risk',
    );
    expect(screen.getByRole('link', { name: /On track: 2 learners/ })).toHaveAttribute(
      'href',
      '/learners?status=on-track',
    );
    expect(screen.getByRole('link', { name: /Not started: 0 learners/ })).toHaveAttribute(
      'href',
      '/learners?status=idle',
    );
  });

  it('celebrates an empty queue instead of showing a blank box', async () => {
    mockApi({
      ...signedInRoutes(),
      'GET /risk-queue': {
        json: queue({ counts: { onTrack: 3, atRisk: 0, idle: 0 }, atRisk: [] }),
      },
    });
    renderAt('/');
    expect(await screen.findByText('Everyone is on track')).toBeInTheDocument();
  });

  it('distinguishes "nobody here yet" from "everyone is fine"', async () => {
    mockApi({
      ...signedInRoutes(),
      'GET /risk-queue': {
        json: queue({ counts: { onTrack: 0, atRisk: 0, idle: 0 }, atRisk: [] }),
      },
    });
    renderAt('/');
    expect(await screen.findByText('No learners in this center yet')).toBeInTheDocument();
  });

  it('shows an error with a retry when the dashboard cannot load', async () => {
    mockApi({
      ...signedInRoutes(),
      'GET /risk-queue': { status: 500, json: { message: 'Something went wrong on our side.' } },
    });
    renderAt('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the dashboard');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
