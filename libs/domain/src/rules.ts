import {
  CourseFacts,
  CourseStatus,
  EarnedSkill,
  LearnerStatus,
  ProgressFacts,
  ProgressMap,
} from './types';

/**
 * Every threshold in the product lives here, named, so a product change is a
 * one-line change and the README can point at a single source of truth.
 */
export const RULES = {
  /** A skill is earned when the course teaching it is at least this complete. */
  SKILL_EARNED_MIN_RATIO: 0.8,
  /**
   * "A course is eligible only when all of its prerequisites are complete."
   * Read literally, complete means 100%. This is deliberately separate from the
   * 80% skill rule. If the product wants prerequisites to unlock at 80% too,
   * change this one constant to 0.8.
   */
  PREREQUISITE_COMPLETE_MIN_RATIO: 1,
  /** At risk means inactive for MORE than 3 days: strictly greater than 72 hours. */
  AT_RISK_AFTER_HOURS: 72,
  /** "Active days in the last 7 days." */
  ACTIVITY_WINDOW_DAYS: 7,
} as const;

const HOUR_MS = 3_600_000;
/** Absorbs floating-point error so exactly 80% is 80%, not 79.999...% */
const EPSILON = 1e-9;

export function completionRatio(completed: number, total: number): number {
  if (!(total > 0)) return 0;
  return Math.min(1, Math.max(0, completed / total));
}

export const toPercent = (ratio: number): number => Math.round(ratio * 100);

const meets = (ratio: number, min: number): boolean => ratio + EPSILON >= min;

export const isSkillEarned = (ratio: number): boolean => meets(ratio, RULES.SKILL_EARNED_MIN_RATIO);
export const isCourseComplete = (ratio: number): boolean => meets(ratio, 1);

export function ratioOf(progress: ProgressFacts | undefined): number {
  return progress ? completionRatio(progress.completedLessons, progress.totalLessons) : 0;
}

/** A prerequisite the learner never started counts as incomplete. */
export function arePrerequisitesMet(
  prerequisiteIds: readonly string[],
  progress: ProgressMap,
): boolean {
  return prerequisiteIds.every((id) =>
    meets(ratioOf(progress.get(id)), RULES.PREREQUISITE_COMPLETE_MIN_RATIO),
  );
}

/**
 * Skills earned so far. A skill taught by several courses is earned once any of
 * them reaches the bar, and is attributed to the furthest-along one.
 */
export function computeEarnedSkills(
  courses: readonly CourseFacts[],
  progress: ProgressMap,
): Map<string, EarnedSkill> {
  const ranked = [...courses]
    .map((course, order) => ({ course, order, ratio: ratioOf(progress.get(course.id)) }))
    .sort((a, b) => b.ratio - a.ratio || a.order - b.order);

  const earned = new Map<string, EarnedSkill>();
  for (const { course, ratio } of ranked) {
    if (!isSkillEarned(ratio)) continue;
    for (const skill of course.skills) {
      if (!earned.has(skill)) {
        earned.set(skill, { skill, courseId: course.id, courseTitle: course.title, ratio });
      }
    }
  }
  return earned;
}

/**
 * Status of one enrolled course. Inactivity runs from the latest completed
 * lesson, or from enrolment if the learner has not started, so someone who
 * enrols and never opens the course is still flagged.
 */
export function courseStatus(progress: ProgressFacts, now: Date): CourseStatus {
  const ratio = completionRatio(progress.completedLessons, progress.totalLessons);
  const referenceAt = progress.lastActivityAt ?? progress.enrolledAt;
  const hoursInactive = Math.max(0, (now.getTime() - referenceAt.getTime()) / HOUR_MS);

  let status: CourseStatus['status'];
  if (isCourseComplete(ratio)) status = 'completed';
  else status = hoursInactive > RULES.AT_RISK_AFTER_HOURS ? 'at-risk' : 'on-track';

  return {
    status,
    ratio,
    percent: toPercent(ratio),
    hoursInactive,
    daysInactive: Math.floor(hoursInactive / 24),
    referenceAt,
  };
}

/** A learner is at risk if any course they are working on is. */
export function learnerStatus(statuses: readonly Pick<CourseStatus, 'status'>[]): LearnerStatus {
  const active = statuses.filter((s) => s.status !== 'completed');
  if (active.length === 0) return 'idle';
  return active.some((s) => s.status === 'at-risk') ? 'at-risk' : 'on-track';
}
