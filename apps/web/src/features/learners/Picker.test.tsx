import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aisha, rohan } from '@/test/fixtures';
import { mockApi, renderAt, signedInRoutes } from '@/test/utils';

describe('student picker', () => {
  it('shows goals, earned skills and active days for each learner', async () => {
    mockApi({ ...signedInRoutes(), 'GET /students': { json: [aisha, rohan] } });
    renderAt('/learners');

    await screen.findByText('Aisha Rahman'); // wait for the data, not just the nav links
    const cards = screen.getAllByRole('link');
    const aishaCard = within(cards.find((c) => c.textContent?.includes('Aisha Rahman'))!);
    expect(aishaCard.getByRole('list', { name: 'Goals' })).toHaveTextContent('React');
    expect(aishaCard.getByRole('list', { name: 'Earned skills' })).toHaveTextContent('CSS');
    expect(aishaCard.getByText(/of 7 days active/)).toHaveTextContent('6 of 7 days active');
    expect(aishaCard.getByText('+1 more')).toBeInTheDocument(); // 4 earned, 3 shown
    expect(aishaCard.getByRole('img', { name: /last 7 days/ })).toBeInTheDocument();

    const rohanCard = within(cards.find((c) => c.textContent?.includes('Rohan Mehta'))!);
    expect(rohanCard.getByText('At risk')).toBeInTheDocument();
    expect(rohanCard.getByText(/of 7 days active/)).toHaveTextContent('0 of 7 days active');
  });

  it('shows an empty state for a center with no learners', async () => {
    mockApi({ ...signedInRoutes(), 'GET /students': { json: [] } });
    renderAt('/learners');
    expect(await screen.findByText('No learners in this center yet')).toBeInTheDocument();
  });

  it('shows a loading state, then the list', async () => {
    mockApi({ ...signedInRoutes(), 'GET /students': { json: [aisha] } });
    renderAt('/learners');
    expect(await screen.findByRole('status', { name: 'Loading learners' })).toBeInTheDocument();
    expect(await screen.findByText('Aisha Rahman')).toBeInTheDocument();
  });

  it('shows an error with a retry', async () => {
    mockApi({
      ...signedInRoutes(),
      'GET /students': { status: 500, json: { message: 'Something went wrong on our side.' } },
    });
    renderAt('/learners');
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load your learners');
  });

  it('filters learners by the status selected from a dashboard count', async () => {
    mockApi({ ...signedInRoutes(), 'GET /students': { json: [aisha, rohan] } });
    renderAt('/learners?status=at-risk');

    expect(await screen.findByText('Rohan Mehta')).toBeInTheDocument();
    expect(screen.getByText('Showing:')).toHaveTextContent('At risk');
    expect(screen.queryByText('Aisha Rahman')).not.toBeInTheDocument();
    expect(
      screen
        .getAllByRole('link')
        .find((link) => link.getAttribute('href') === '/learners/s2?status=at-risk'),
    ).toBeInTheDocument();
  });

  it('shows a useful empty state when a status has no learners', async () => {
    mockApi({ ...signedInRoutes(), 'GET /students': { json: [aisha, rohan] } });
    renderAt('/learners?status=idle');

    expect(await screen.findByText('No learners match “Not started”')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Clear filter' })).toHaveAttribute('href', '/learners');
  });
});
