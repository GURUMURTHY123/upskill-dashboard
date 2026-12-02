import {
  arePrerequisitesMet,
  computeEarnedSkills,
  isCourseComplete,
  ratioOf,
  toPercent,
} from './rules';
import { humanizeSkill } from './skills';
import { CourseFacts, ProgressMap } from './types';

export type PathNodeState = 'completed' | 'in-progress' | 'ready' | 'locked';

export interface PathNode {
  courseId: string;
  title: string;
  ratio: number;
  percent: number;
  /** completed > locked > in-progress > ready. Locked wins even if lessons were done early. */
  state: PathNodeState;
  prerequisiteIds: string[];
  /** True for the course that teaches the goal itself, false for a step on the way. */
  teachesGoal: boolean;
}

export interface GoalPath {
  skill: string;
  skillName: string;
  earned: boolean;
  earnedBy: { courseId: string; title: string } | null;
  /** Prerequisites first, the goal course last. Empty if nothing teaches the skill. */
  nodes: PathNode[];
}

export interface GoalPathInput {
  goals: readonly string[];
  courses: readonly CourseFacts[];
  progress: ProgressMap;
  skillNames?: Readonly<Record<string, string>>;
}

/** The goal course plus everything it transitively needs, prerequisites first. */
function chainTo(courseId: string, byId: Map<string, CourseFacts>): CourseFacts[] {
  const out: CourseFacts[] = [];
  const done = new Set<string>();
  const visiting = new Set<string>();

  const visit = (id: string) => {
    const course = byId.get(id);
    if (!course || done.has(id) || visiting.has(id)) return; // `visiting` makes a cycle harmless
    visiting.add(id);
    [...course.prerequisites].sort().forEach(visit);
    visiting.delete(id);
    done.add(id);
    out.push(course);
  };
  visit(courseId);
  return out;
}

/**
 * For each goal, the route a learner would take: which courses, in what order,
 * and where they currently stand on each.
 */
export function buildGoalPaths(input: GoalPathInput): GoalPath[] {
  const { goals, courses, progress, skillNames } = input;
  const byId = new Map(courses.map((c) => [c.id, c]));
  const earned = computeEarnedSkills(courses, progress);

  return goals.map((skill): GoalPath => {
    const base = { skill, skillName: humanizeSkill(skill, skillNames) };
    const teachers = courses.filter((c) => c.skills.includes(skill));
    const earnedBy = earned.get(skill);
    if (teachers.length === 0) return { ...base, earned: false, earnedBy: null, nodes: [] };

    // The route that is furthest along, then the shortest, then by id for stability.
    const best = [...teachers]
      .map((c) => ({ c, ratio: ratioOf(progress.get(c.id)), length: chainTo(c.id, byId).length }))
      .sort((a, b) => b.ratio - a.ratio || a.length - b.length || a.c.id.localeCompare(b.c.id))[0]!
      .c;

    const nodes = chainTo(best.id, byId).map((course): PathNode => {
      const ratio = ratioOf(progress.get(course.id));
      const started = (progress.get(course.id)?.completedLessons ?? 0) > 0;
      let state: PathNodeState;
      if (isCourseComplete(ratio)) state = 'completed';
      else if (!arePrerequisitesMet(course.prerequisites, progress)) state = 'locked';
      else state = started ? 'in-progress' : 'ready';

      return {
        courseId: course.id,
        title: course.title,
        ratio,
        percent: toPercent(ratio),
        state,
        prerequisiteIds: course.prerequisites,
        teachesGoal: course.skills.includes(skill),
      };
    });

    return {
      ...base,
      earned: earnedBy !== undefined,
      earnedBy: earnedBy ? { courseId: earnedBy.courseId, title: earnedBy.courseTitle } : null,
      nodes,
    };
  });
}
