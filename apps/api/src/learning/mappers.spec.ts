import type { CourseFacts, ProgressFacts } from '@upskill/domain';
import { buildAvailableCourses, buildCourseViews, buildSummary } from './mappers';
import { Catalog, LearnerSnapshot } from './learning.types';

// "Now" in the seed's world: 6 Oct 2026, 10:00 IST.
const NOW = new Date('2026-10-06T10:00:00+05:30');
const TZ = 'Asia/Kolkata';
const d = (s: string) => new Date(s);

const courses: CourseFacts[] = [
  {
    id: 'c1',
    title: 'Web Foundations',
    skills: ['css', 'frontend', 'html'],
    prerequisites: [],
    totalLessons: 12,
  },
  {
    id: 'c2',
    title: 'JavaScript Essentials',
    skills: ['frontend', 'javascript'],
    prerequisites: ['c1'],
    totalLessons: 12,
  },
  {
    id: 'c3',
    title: 'React Basics',
    skills: ['frontend', 'react'],
    prerequisites: ['c2'],
    totalLessons: 16,
  },
  {
    id: 'c4',
    title: 'SQL Fundamentals',
    skills: ['data', 'sql'],
    prerequisites: [],
    totalLessons: 10,
  },
  {
    id: 'c5',
    title: 'Building Dashboards',
    skills: ['dashboards', 'sql'],
    prerequisites: ['c4'],
    totalLessons: 12,
  },
  {
    id: 'c6',
    title: 'User Research 101',
    skills: ['product', 'user-research'],
    prerequisites: [],
    totalLessons: 10,
  },
];
const catalog: Catalog = {
  courses,
  byId: new Map(courses.map((c) => [c.id, c])),
  skillNames: {
    html: 'HTML',
    css: 'CSS',
    frontend: 'Frontend',
    javascript: 'JavaScript',
    react: 'React',
    sql: 'SQL',
    data: 'Data',
    dashboards: 'Dashboards',
    product: 'Product',
    'user-research': 'User research',
  },
};

const prog = (
  courseId: string,
  done: number,
  total: number,
  enrolled: string,
  last: string,
): ProgressFacts => ({
  courseId,
  completedLessons: done,
  totalLessons: total,
  enrolledAt: d(enrolled),
  lastActivityAt: d(last),
});

const aisha: LearnerSnapshot = {
  id: 's1',
  name: 'Aisha Rahman',
  goals: ['frontend', 'react'],
  progress: new Map([
    ['c1', prog('c1', 12, 12, '2026-08-12T09:00:00+05:30', '2026-09-14T18:00:00+05:30')],
    ['c2', prog('c2', 10, 12, '2026-08-28T09:00:00+05:30', '2026-10-04T20:15:00+05:30')],
    ['c3', prog('c3', 4, 16, '2026-09-15T09:00:00+05:30', '2026-10-05T12:00:00+05:30')],
  ]),
  recentCompletions: [
    d('2026-10-05T12:00:00+05:30'),
    d('2026-10-04T20:15:00+05:30'),
    d('2026-10-04T08:00:00+05:30'),
  ],
  movedFrom: null,
};
const rohan: LearnerSnapshot = {
  id: 's2',
  name: 'Rohan Mehta',
  goals: ['sql', 'dashboards'],
  progress: new Map([
    ['c4', prog('c4', 10, 10, '2026-07-20T10:00:00+05:30', '2026-08-30T17:00:00+05:30')],
    ['c5', prog('c5', 3, 12, '2026-09-01T10:00:00+05:30', '2026-09-28T16:40:00+05:30')],
  ]),
  recentCompletions: [],
  movedFrom: null,
};
const priya: LearnerSnapshot = {
  id: 's3',
  name: 'Priya Nair',
  goals: ['product', 'user-research'],
  progress: new Map([
    ['c6', prog('c6', 5, 10, '2026-09-10T11:00:00+05:30', '2026-10-03T21:10:00+05:30')],
  ]),
  recentCompletions: [d('2026-10-03T21:10:00+05:30')],
  movedFrom: null,
};

describe('buildCourseViews', () => {
  it('lists courses in enrolment order with percent and status', () => {
    const rows = buildCourseViews(aisha, catalog, NOW).map((v) => v.row);
    expect(rows.map((r) => [r.courseId, r.percent, r.status])).toEqual([
      ['c1', 100, 'completed'],
      ['c2', 83, 'on-track'],
      ['c3', 25, 'on-track'],
    ]);
  });

  it('flags a course enrolled ahead of its prerequisite', () => {
    const c3 = buildCourseViews(aisha, catalog, NOW).find((v) => v.row.courseId === 'c3')!.row;
    expect(c3.prerequisitesMet).toBe(false);
    expect(c3.prerequisites).toEqual([
      { courseId: 'c2', title: 'JavaScript Essentials', complete: false },
    ]);
  });

  it('marks a stalled course at-risk after more than 3 days', () => {
    const c5 = buildCourseViews(rohan, catalog, NOW).find((v) => v.row.courseId === 'c5')!;
    expect(c5.status).toBe('at-risk');
    expect(c5.row.daysInactive).toBe(7);
    expect(c5.hoursInactive).toBeGreaterThan(168);
  });

  it('keeps a course 2.5 days quiet on-track', () => {
    expect(buildCourseViews(priya, catalog, NOW)[0]!.status).toBe('on-track');
  });

  it('reports zero days inactive for a finished course, however old', () => {
    expect(buildCourseViews(aisha, catalog, NOW)[0]!.row.daysInactive).toBe(0);
  });
});

describe('buildSummary', () => {
  it('rolls up the learner: goals, earned skills, activity, status', () => {
    const s = buildSummary(aisha, catalog, NOW, TZ);
    expect(s.goals.map((g) => g.name)).toEqual(['Frontend', 'React']);
    expect(s.earnedSkills.map((e) => e.name)).toEqual(['CSS', 'Frontend', 'HTML', 'JavaScript']);
    expect(s.activity).toHaveLength(7);
    expect(s.activeDaysLast7).toBe(2); // 4 Oct and 5 Oct
    expect(s.status).toBe('on-track');
    expect(s.enrolledCourseCount).toBe(3);
  });

  it('earns JavaScript at 83% but not React at 25%', () => {
    const names = buildSummary(aisha, catalog, NOW, TZ).earnedSkills.map((e) => e.slug);
    expect(names).toContain('javascript');
    expect(names).not.toContain('react');
  });

  it('is at-risk with zero active days when nothing happened this week', () => {
    const s = buildSummary(rohan, catalog, NOW, TZ);
    expect(s.status).toBe('at-risk');
    expect(s.activeDaysLast7).toBe(0);
    expect(s.earnedSkills.map((e) => e.slug)).toEqual(['data', 'sql']);
  });

  it('is idle for a learner with nothing enrolled', () => {
    const none: LearnerSnapshot = {
      id: 's9',
      name: 'New',
      goals: [],
      progress: new Map(),
      recentCompletions: [],
      movedFrom: null,
    };
    expect(buildSummary(none, catalog, NOW, TZ).status).toBe('idle');
  });
});

describe('buildAvailableCourses', () => {
  it('lists unenrolled courses, eligible first, with what blocks the rest', () => {
    const out = buildAvailableCourses(aisha, catalog);
    expect(out.map((c) => [c.courseId, c.eligible])).toEqual([
      ['c4', true],
      ['c6', true],
      ['c5', false],
    ]);
    expect(out.find((c) => c.courseId === 'c5')!.missingPrerequisites).toEqual([
      { courseId: 'c4', title: 'SQL Fundamentals' },
    ]);
  });
  it('omits courses the learner already has', () => {
    expect(buildAvailableCourses(aisha, catalog).map((c) => c.courseId)).not.toContain('c1');
  });
});
