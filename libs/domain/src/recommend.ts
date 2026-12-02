import {
  arePrerequisitesMet,
  completionRatio,
  computeEarnedSkills,
  isCourseComplete,
  ratioOf,
} from './rules';
import { humanizeSkill } from './skills';
import { CourseFacts, ProgressMap } from './types';

export interface RecommendInput {
  goals: readonly string[];
  courses: readonly CourseFacts[];
  progress: ProgressMap;
  enrolledCourseIds: ReadonlySet<string>;
  skillNames?: Readonly<Record<string, string>>;
}

export type RecommendationKind =
  | 'continue' // already enrolled and under way, and it teaches a goal
  | 'start' //    teaches a goal and the learner is ready for it
  | 'unlock' //   a prerequisite on the way to a goal course
  | 'explore'; // every goal is earned; suggest something they are ready for

export interface Recommendation {
  courseId: string;
  courseTitle: string;
  enrolled: boolean;
  remainingLessons: number;
  kind: RecommendationKind;
  /** The unearned goal skill this serves. Empty for `explore`. */
  goal: string;
  /** The course that actually teaches the goal. Equals `courseId` unless `unlock`. */
  target: { courseId: string; title: string };
  /** Prerequisite steps between this course and the goal course. */
  hops: number;
  reason: string;
  score: number;
}

interface Step {
  courseId: string;
  hops: number;
}

const plural = (n: number) => `${n} lesson${n === 1 ? '' : 's'} left`;

/**
 * Recommend one course.
 *
 * Every course is a candidate, enrolled or not. A learner already enrolled in
 * everything that teaches their goal still deserves guidance, and that guidance
 * is usually "finish the thing blocking the thing you want".
 *
 * For each unearned goal we find the courses that teach it, then walk back along
 * unmet prerequisites to the first course the learner can act on today. Courses
 * closer to the goal, already under way, and nearly finished score higher.
 */
export function recommendNext(input: RecommendInput): Recommendation | null {
  const { goals, courses, progress, enrolledCourseIds, skillNames } = input;
  const byId = new Map(courses.map((c) => [c.id, c]));
  const earned = computeEarnedSkills(courses, progress);
  const unearned = goals.filter((g) => !earned.has(g));

  const completed = (id: string) => progress.get(id)?.completedLessons ?? 0;
  const remaining = (c: CourseFacts) => Math.max(0, c.totalLessons - completed(c.id));

  /** First course on the way to `id` that has all its prerequisites met. */
  const resolveActionable = (id: string, seen: Set<string>, hops: number): Step | null => {
    const course = byId.get(id);
    if (!course || seen.has(id)) return null;
    seen.add(id);

    const unmet = course.prerequisites
      .filter((p) => !isCourseComplete(ratioOf(progress.get(p))))
      .map((p) => byId.get(p))
      .filter((c): c is CourseFacts => c !== undefined)
      .sort(
        (a, b) =>
          ratioOf(progress.get(b.id)) - ratioOf(progress.get(a.id)) || a.id.localeCompare(b.id),
      );

    if (unmet.length === 0) return { courseId: id, hops };
    for (const p of unmet) {
      const step = resolveActionable(p.id, seen, hops + 1);
      if (step) return step;
    }
    return null;
  };

  let best: Recommendation | null = null;
  for (const goal of unearned) {
    for (const target of courses.filter((c) => c.skills.includes(goal))) {
      const step = resolveActionable(target.id, new Set(), 0);
      const action = step && byId.get(step.courseId);
      if (!step || !action) continue;

      const started = completed(action.id) > 0;
      const bonusGoals = unearned.filter((g) => g !== goal && action.skills.includes(g)).length;
      const score =
        100 -
        25 * step.hops +
        (started ? 15 : 0) +
        (step.hops === 0 ? 10 : 0) +
        10 * (1 - remaining(action) / Math.max(1, action.totalLessons)) +
        5 * bonusGoals;

      const goalName = humanizeSkill(goal, skillNames);
      const direct = step.hops === 0;
      const kind: RecommendationKind = direct ? (started ? 'continue' : 'start') : 'unlock';
      const reason = direct
        ? started
          ? `Continue ${action.title}: ${plural(remaining(action))}, and it teaches ${goalName}, one of your goals.`
          : `Start ${action.title}: it teaches ${goalName}, one of your goals, and you already meet its prerequisites.`
        : started
          ? `Finish ${action.title} (${plural(remaining(action))}) to unlock ${target.title}, which teaches ${goalName}, one of your goals.`
          : `Start ${action.title} to work towards ${target.title}, which teaches ${goalName}, one of your goals.`;

      const candidate: Recommendation = {
        courseId: action.id,
        courseTitle: action.title,
        enrolled: enrolledCourseIds.has(action.id),
        remainingLessons: remaining(action),
        kind,
        goal,
        target: { courseId: target.id, title: target.title },
        hops: step.hops,
        reason,
        score,
      };
      if (!best || candidate.score > best.score) best = candidate;
    }
  }
  if (best) return best;

  return exploreFallback(courses, progress, enrolledCourseIds, earned);
}

/** Every goal is earned (or unreachable): offer a course they are ready for. */
function exploreFallback(
  courses: readonly CourseFacts[],
  progress: ProgressMap,
  enrolledCourseIds: ReadonlySet<string>,
  earned: ReturnType<typeof computeEarnedSkills>,
): Recommendation | null {
  const ready = courses
    .filter((c) => !enrolledCourseIds.has(c.id))
    .filter((c) => completionRatio(completedOf(progress, c.id), c.totalLessons) < 1)
    .filter((c) => arePrerequisitesMet(c.prerequisites, progress))
    .map((c) => ({ c, fresh: c.skills.filter((s) => !earned.has(s)).length }))
    .sort((a, b) => b.fresh - a.fresh || a.c.id.localeCompare(b.c.id));

  const pick = ready[0]?.c;
  if (!pick) return null;
  return {
    courseId: pick.id,
    courseTitle: pick.title,
    enrolled: false,
    remainingLessons: pick.totalLessons,
    kind: 'explore',
    goal: '',
    target: { courseId: pick.id, title: pick.title },
    hops: 0,
    reason: `You have earned every skill you set out to learn. ${pick.title} is a good next step, and you already meet its prerequisites.`,
    score: 0,
  };
}

const completedOf = (progress: ProgressMap, id: string) => progress.get(id)?.completedLessons ?? 0;
