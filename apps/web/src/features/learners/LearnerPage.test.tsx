import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AvailableCourse, StudentCourse } from '@upskill/contracts';
import { describe, expect, it } from 'vitest';
import { checkIn, course, rohan, rohanCourses, rohanPath } from '@/test/fixtures';
import { mockApi, renderAt, signedInRoutes, type Route } from '@/test/utils';

const available = (over: Partial<AvailableCourse> = {}): AvailableCourse => ({
  courseId: 'c6',
  title: 'User Research 101',
  skills: [{ slug: 'user-research', name: 'User research' }],
  totalLessons: 10,
  eligible: true,
  missingPrerequisites: [],
  ...over,
});

/** A small in-memory backend: enrolling really changes what the next GET returns, like the real API. */
function backend() {
  let courses: StudentCourse[] = [...rohanCourses];
  let open: AvailableCourse[] = [
    available(),
    available({ courseId: 'c1', title: 'Web Foundations', totalLessons: 12 }),
  ];
  const routes: Record<string, Route> = {
    ...signedInRoutes(),
    'GET /students': { json: [rohan] },
    'GET /students/s2': { json: rohan },
    'GET /students/s2/courses': () => ({ json: courses }),
    'GET /students/s2/courses/available': () => ({ json: open }),
    'GET /students/s2/path': { json: rohanPath },
    'GET /students/s2/check-ins': { json: [checkIn] },
    'GET /students/s2/recommendation': {
      json: {
        recommendation: {
          courseId: 'c5',
          courseTitle: 'Building Dashboards',
          enrolled: true,
          remainingLessons: 9,
          kind: 'continue',
          goal: 'dashboards',
          goalName: 'Dashboards',
          target: { courseId: 'c5', title: 'Building Dashboards' },
          hops: 0,
          reason:
            'Continue Building Dashboards: 9 lessons left, and it teaches Dashboards, one of your goals.',
        },
      },
    },
    'POST /students/s2/enrollments': ({ body }) => {
      const { courseId } = body as { courseId: string };
      const picked = open.find((c) => c.courseId === courseId)!;
      const row = course({
        courseId,
        title: picked.title,
        completedLessons: 0,
        totalLessons: picked.totalLessons,
        percent: 0,
        status: 'on-track',
        lastActivityAt: null,
        skills: picked.skills,
      });
      courses = [...courses, row];
      open = open.filter((c) => c.courseId !== courseId);
      return { status: 201, json: row };
    },
  };
  return routes;
}

describe('learner page', () => {
  it('shows everything the coach needs, each in its own section', async () => {
    mockApi(backend());
    renderAt('/learners/s2');

    expect(await screen.findByRole('heading', { name: 'Rohan Mehta' })).toBeInTheDocument();
    expect(
      await screen.findByText(/Continue Building Dashboards: 9 lessons left/),
    ).toBeInTheDocument();

    const mine = within(await screen.findByRole('region', { name: 'My courses' }));
    expect(await mine.findByText('25% complete')).toBeInTheDocument();
    expect(mine.getByText('At risk')).toBeInTheDocument();
    expect(mine.getByText(/7 days inactive/)).toBeInTheDocument();
    expect(mine.getByText('100% complete')).toBeInTheDocument();

    expect(await screen.findByText('Nudged Rohan to pick Dashboards back up.')).toBeInTheDocument();
  });

  it('updates the screen straight after enrolling', async () => {
    const user = userEvent.setup();
    mockApi(backend());
    renderAt('/learners/s2');

    const enrol = await screen.findByRole('button', { name: 'Enroll in User Research 101' });
    const mine = within(await screen.findByRole('region', { name: 'My courses' }));
    expect(mine.queryByText('User Research 101')).not.toBeInTheDocument();

    await user.click(enrol);

    // It joins "My courses" ...
    expect(await mine.findByText('User Research 101')).toBeInTheDocument();
    // ... leaves "Enrol in a course" ...
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Enroll in User Research 101' }),
      ).not.toBeInTheDocument(),
    );
    // ... and the coach is told.
    expect(await screen.findByText('Enrolled in User Research 101')).toBeInTheDocument();
    // The other option is untouched.
    expect(screen.getByRole('button', { name: 'Enroll in Web Foundations' })).toBeInTheDocument();
  });

  it('sends exactly the course that was clicked', async () => {
    const user = userEvent.setup();
    const { calls } = mockApi(backend());
    renderAt('/learners/s2');
    await user.click(await screen.findByRole('button', { name: 'Enroll in Web Foundations' }));
    await waitFor(() =>
      expect(calls.find((c) => c.key === 'POST /students/s2/enrollments')?.body).toEqual({
        courseId: 'c1',
      }),
    );
  });

  it('explains a refusal and leaves the lists alone', async () => {
    const user = userEvent.setup();
    const routes = backend();
    routes['POST /students/s2/enrollments'] = {
      status: 422,
      json: { message: 'Not eligible yet. Complete SQL Fundamentals first.' },
    };
    mockApi(routes);
    renderAt('/learners/s2');

    await user.click(await screen.findByRole('button', { name: 'Enroll in User Research 101' }));

    expect(
      await screen.findByText('Not eligible yet. Complete SQL Fundamentals first.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enroll in User Research 101' })).toBeEnabled(); // can try again
    expect(
      within(screen.getByRole('region', { name: 'My courses' })).queryByText('User Research 101'),
    ).not.toBeInTheDocument();
  });

  it('locks a course whose prerequisite is unmet instead of offering Enroll', async () => {
    const routes = backend();
    routes['GET /students/s2/courses/available'] = {
      json: [
        available({
          courseId: 'c3',
          title: 'React Basics',
          eligible: false,
          missingPrerequisites: [{ courseId: 'c2', title: 'JavaScript Essentials' }],
        }),
      ],
    };
    mockApi(routes);
    renderAt('/learners/s2');
    expect(await screen.findByText('Finish JavaScript Essentials first')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Enroll in React Basics' }),
    ).not.toBeInTheDocument();
  });

  it('shows a designed empty state when a learner has no check-ins', async () => {
    const routes = backend();
    routes['GET /students/s2/check-ins'] = { json: [] };
    mockApi(routes);
    renderAt('/learners/s2');
    expect(await screen.findByText('No check-ins yet')).toBeInTheDocument();
  });

  it('shows an error with a retry, scoped to the section that failed', async () => {
    const user = userEvent.setup();
    const routes = backend();
    let attempts = 0;
    routes['GET /students/s2/courses'] = () =>
      ++attempts === 1
        ? { status: 500, json: { message: 'Something went wrong on our side.' } }
        : { json: rohanCourses };
    mockApi(routes);
    renderAt('/learners/s2');

    const mine = within(await screen.findByRole('region', { name: 'My courses' }));
    expect(await mine.findByRole('alert')).toHaveTextContent('Something went wrong on our side.');
    // The rest of the page still works.
    expect(screen.getByRole('heading', { name: 'Rohan Mehta' })).toBeInTheDocument();

    await user.click(mine.getByRole('button', { name: 'Try again' }));
    expect(await mine.findByText('25% complete')).toBeInTheDocument();
  });

  it('says "not found" for a learner outside the coach\'s center', async () => {
    const routes = backend();
    routes['GET /students/s9'] = { status: 404, json: { message: 'Learner not found.' } };
    mockApi(routes);
    renderAt('/learners/s9');
    expect(await screen.findByText('Learner not found')).toBeInTheDocument();
    expect(screen.getByText(/may have moved to another center/)).toBeInTheDocument();
  });

  it('saves a check-in and lists it first', async () => {
    const user = userEvent.setup();
    const routes = backend();
    routes['POST /students/s2/check-ins'] = ({ body }) => ({
      status: 201,
      json: {
        ...checkIn,
        id: 'ci2',
        kind: (body as { kind: string }).kind,
        note: (body as { note: string }).note,
        createdAt: '2026-12-02T06:00:00.000Z',
      },
    });
    mockApi(routes);
    renderAt('/learners/s2');

    const save = await screen.findByRole('button', { name: 'Save check-in' });
    expect(save).toBeDisabled(); // nothing to save yet
    await user.click(screen.getByLabelText('Call'));
    await user.type(screen.getByLabelText('What happened?'), 'Called, rebooked for Thursday.');
    await user.click(save);

    const list = within(await screen.findByRole('list', { name: 'Check-in history' }));
    expect(await list.findByText('Called, rebooked for Thursday.')).toBeInTheDocument();
    expect(list.getAllByRole('listitem')[0]).toHaveTextContent('Called, rebooked for Thursday.');
  });
});
