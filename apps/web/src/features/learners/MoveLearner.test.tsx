import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { checkIn, rohan, rohanCourses, rohanPath } from '@/test/fixtures';
import { mockApi, renderAt, signedInRoutes, type Route } from '@/test/utils';

const centers = [
  { id: 'ctr_blr', name: 'Bengaluru', timezone: 'Asia/Kolkata' },
  { id: 'ctr_hyd', name: 'Hyderabad', timezone: 'Asia/Kolkata' },
];

/** Rohan's profile, with a center list and a transfer route the test can swap. */
function backend(transfer: Route) {
  let moved = false;
  const routes: Record<string, Route> = {
    ...signedInRoutes(),
    // After a successful move he is no longer in Meera's center.
    'GET /students': () => ({ json: moved ? [] : [rohan] }),
    'GET /students/s2': { json: rohan },
    'GET /students/s2/courses': { json: rohanCourses },
    'GET /students/s2/courses/available': { json: [] },
    'GET /students/s2/path': { json: rohanPath },
    'GET /students/s2/check-ins': { json: [checkIn] },
    'GET /students/s2/recommendation': { json: { recommendation: null } },
    'GET /centers': { json: centers },
    'POST /students/s2/transfer': async (request) => {
      const reply = typeof transfer === 'function' ? await transfer(request) : transfer;
      if ((reply.status ?? 200) < 400) moved = true;
      return reply;
    },
  };
  return routes;
}

async function openMoveDialog() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: /move to another center/i }));
  return { user, dialog: await screen.findByRole('dialog', { name: /move rohan mehta/i }) };
}

describe('moving a learner to another center', () => {
  it('moves him after confirmation, says what travels, and returns to the list', async () => {
    const api = mockApi(
      backend({
        json: {
          studentId: 's2',
          fromCenterId: 'ctr_blr',
          toCenterId: 'ctr_hyd',
          toCenterName: 'Hyderabad',
          movedAt: '2026-12-10T10:00:00.000Z',
        },
      }),
    );
    renderAt('/learners/s2');
    const { user, dialog } = await openMoveDialog();

    // What moves and what stays is spelled out before anything happens.
    expect(dialog).toHaveTextContent(
      /courses, lesson progress, activity, goals and earned skills/i,
    );
    expect(dialog).toHaveTextContent(/check-in notes stay in Bengaluru/i);

    // His own center is not offered.
    const select = within(dialog).getByLabelText(/new center/i);
    await waitFor(() =>
      expect(
        within(select)
          .getAllByRole('option')
          .map((o) => o.textContent),
      ).toEqual(['Choose a center', 'Hyderabad']),
    );
    await user.selectOptions(select, 'ctr_hyd');
    await user.click(within(dialog).getByRole('button', { name: /move rohan mehta/i }));

    expect(await screen.findByText('Rohan Mehta moved to Hyderabad')).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === 'POST /students/s2/transfer')?.body).toEqual({
      toCenterId: 'ctr_hyd',
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    // Back on the list, which no longer includes him.
    expect(await screen.findByText(/no learners/i)).toBeInTheDocument();
  });

  it("keeps the dialog open with the server's reason when the move is refused", async () => {
    mockApi(
      backend({
        status: 409,
        json: { message: 'This learner has already been moved to another center.' },
      }),
    );
    renderAt('/learners/s2');
    const { user, dialog } = await openMoveDialog();
    await user.selectOptions(await within(dialog).findByLabelText(/new center/i), 'ctr_hyd');
    await user.click(within(dialog).getByRole('button', { name: /move rohan mehta/i }));

    expect(
      await within(dialog).findByText('This learner has already been moved to another center.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Rohan Mehta' })).toBeInTheDocument();
  });

  it('tells the new coach where a moved learner came from', async () => {
    mockApi({
      ...backend({ json: {} }),
      'GET /students/s2': {
        json: {
          ...rohan,
          movedFrom: { centerName: 'Bengaluru', movedAt: '2026-12-10T04:30:00.000Z' },
        },
      },
    });
    renderAt('/learners/s2');
    expect(
      await screen.findByText(/moved here from bengaluru on 10 dec 2026/i),
    ).toBeInTheDocument();
  });
});
