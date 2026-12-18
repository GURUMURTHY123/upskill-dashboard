import type { Coach, LearnerSummary, StudentCourse, GoalPath, CheckIn } from '@upskill/contracts';

const days = [
  '2026-09-30',
  '2026-10-01',
  '2026-10-02',
  '2026-10-03',
  '2026-10-04',
  '2026-10-05',
  '2026-10-06',
];
export const week = (counts: number[]) => days.map((date, i) => ({ date, count: counts[i] ?? 0 }));

export const coach: Coach = {
  id: 'coach_blr',
  name: 'Meera Iyer',
  email: 'meera@upskill.dev',
  center: { id: 'ctr_blr', name: 'Bengaluru', timezone: 'Asia/Kolkata' },
};

export const rohan: LearnerSummary = {
  id: 's2',
  name: 'Rohan Mehta',
  status: 'at-risk',
  enrolledCourseCount: 2,
  movedFrom: null,
  activeDaysLast7: 0,
  activity: week([]),
  goals: [
    { slug: 'sql', name: 'SQL' },
    { slug: 'dashboards', name: 'Dashboards' },
  ],
  earnedSkills: [{ slug: 'sql', name: 'SQL', courseId: 'c4', courseTitle: 'SQL Fundamentals' }],
};
export const aisha: LearnerSummary = {
  id: 's1',
  name: 'Aisha Rahman',
  status: 'on-track',
  enrolledCourseCount: 3,
  movedFrom: null,
  activeDaysLast7: 6,
  activity: week([1, 1, 1, 1, 1, 1, 0]),
  goals: [{ slug: 'react', name: 'React' }],
  earnedSkills: [
    { slug: 'html', name: 'HTML', courseId: 'c1', courseTitle: 'Web Foundations' },
    { slug: 'css', name: 'CSS', courseId: 'c1', courseTitle: 'Web Foundations' },
    { slug: 'frontend', name: 'Frontend', courseId: 'c1', courseTitle: 'Web Foundations' },
    {
      slug: 'javascript',
      name: 'JavaScript',
      courseId: 'c2',
      courseTitle: 'JavaScript Essentials',
    },
  ],
};

export const course = (over: Partial<StudentCourse>): StudentCourse => ({
  courseId: 'c4',
  title: 'SQL Fundamentals',
  skills: [{ slug: 'sql', name: 'SQL' }],
  completedLessons: 10,
  totalLessons: 10,
  percent: 100,
  status: 'completed',
  daysInactive: 0,
  enrolledAt: '2026-07-20T04:30:00.000Z',
  lastActivityAt: '2026-08-30T11:30:00.000Z',
  prerequisites: [],
  prerequisitesMet: true,
  ...over,
});

export const rohanCourses: StudentCourse[] = [
  course({}),
  course({
    courseId: 'c5',
    title: 'Building Dashboards',
    skills: [{ slug: 'dashboards', name: 'Dashboards' }],
    completedLessons: 3,
    totalLessons: 12,
    percent: 25,
    status: 'at-risk',
    daysInactive: 7,
    prerequisites: [{ courseId: 'c4', title: 'SQL Fundamentals', complete: true }],
  }),
];

export const rohanPath: GoalPath[] = [
  {
    skill: 'sql',
    skillName: 'SQL',
    earned: true,
    earnedBy: { courseId: 'c4', title: 'SQL Fundamentals' },
    nodes: [
      {
        courseId: 'c4',
        title: 'SQL Fundamentals',
        percent: 100,
        state: 'completed',
        prerequisiteIds: [],
        teachesGoal: true,
      },
    ],
  },
];

export const checkIn: CheckIn = {
  id: 'ci1',
  studentId: 's2',
  coach: { id: 'coach_blr', name: 'Meera Iyer' },
  kind: 'nudge',
  note: 'Nudged Rohan to pick Dashboards back up.',
  createdAt: '2026-12-01T05:40:00.000Z',
};
