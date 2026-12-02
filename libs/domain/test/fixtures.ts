import { CourseFacts, ProgressFacts } from '../src';

/** The six seed courses, exactly as in the take-home's courses.json. */
export const COURSES: CourseFacts[] = [
  {
    id: 'c1',
    title: 'Web Foundations',
    skills: ['html', 'css', 'frontend'],
    prerequisites: [],
    totalLessons: 12,
  },
  {
    id: 'c2',
    title: 'JavaScript Essentials',
    skills: ['javascript', 'frontend'],
    prerequisites: ['c1'],
    totalLessons: 12,
  },
  {
    id: 'c3',
    title: 'React Basics',
    skills: ['react', 'frontend'],
    prerequisites: ['c2'],
    totalLessons: 16,
  },
  {
    id: 'c4',
    title: 'SQL Fundamentals',
    skills: ['sql', 'data'],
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
    skills: ['user-research', 'product'],
    prerequisites: [],
    totalLessons: 10,
  },
];

export const d = (iso: string) => new Date(iso);

export function progress(
  courseId: string,
  completedLessons: number,
  totalLessons: number,
  enrolledAt = '2026-08-01T00:00:00Z',
  lastActivityAt: string | null = null,
): ProgressFacts {
  return {
    courseId,
    completedLessons,
    totalLessons,
    enrolledAt: d(enrolledAt),
    lastActivityAt: lastActivityAt ? d(lastActivityAt) : null,
  };
}

export const byCourse = (...rows: ProgressFacts[]) => new Map(rows.map((r) => [r.courseId, r]));

/** Aisha (s1) from the seed: c1 done, c2 10/12, c3 4/16. */
export const AISHA = byCourse(
  progress('c1', 12, 12, '2026-08-12T03:30:00Z', '2026-09-14T12:30:00Z'),
  progress('c2', 10, 12, '2026-08-28T03:30:00Z', '2026-10-04T14:45:00Z'),
  progress('c3', 4, 16, '2026-09-15T03:30:00Z', '2026-10-05T06:30:00Z'),
);
/** Rohan (s2): c4 done, c5 3/12. */
export const ROHAN = byCourse(
  progress('c4', 10, 10, '2026-07-20T04:30:00Z', '2026-08-30T11:30:00Z'),
  progress('c5', 3, 12, '2026-09-01T04:30:00Z', '2026-09-28T11:10:00Z'),
);
/** Priya (s3): c6 5/10. */
export const PRIYA = byCourse(
  progress('c6', 5, 10, '2026-09-10T05:30:00Z', '2026-10-03T15:40:00Z'),
);
