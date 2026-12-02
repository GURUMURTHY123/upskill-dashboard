/**
 * Plain data the rules operate on. These are deliberately not Prisma types:
 * the domain library knows nothing about the database or the web framework.
 */
export interface CourseFacts {
  id: string;
  title: string;
  /** Skill slugs this course teaches. */
  skills: string[];
  /** Ids of courses that must be complete first. */
  prerequisites: string[];
  totalLessons: number;
}

/** One learner's state in one course they are enrolled in. */
export interface ProgressFacts {
  courseId: string;
  completedLessons: number;
  totalLessons: number;
  enrolledAt: Date;
  /** Latest lesson completion, or null if nothing has been completed yet. */
  lastActivityAt: Date | null;
}

export type ProgressMap = ReadonlyMap<string, ProgressFacts>;

export type CourseStatusKind = 'completed' | 'on-track' | 'at-risk';
/** `idle` means the learner has no course in progress, so risk does not apply. */
export type LearnerStatus = 'on-track' | 'at-risk' | 'idle';

export interface CourseStatus {
  status: CourseStatusKind;
  /** 0..1 */
  ratio: number;
  /** Rounded 0..100, for display only. Rules never use this. */
  percent: number;
  hoursInactive: number;
  daysInactive: number;
  /** What inactivity was measured from: last activity, else enrolment. */
  referenceAt: Date;
}

export interface EarnedSkill {
  skill: string;
  courseId: string;
  courseTitle: string;
  ratio: number;
}
