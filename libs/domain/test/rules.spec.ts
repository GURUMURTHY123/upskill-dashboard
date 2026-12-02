import {
  RULES,
  arePrerequisitesMet,
  completionRatio,
  courseStatus,
  computeEarnedSkills,
  isSkillEarned,
  learnerStatus,
  toPercent,
} from '../src';
import { AISHA, COURSES, ROHAN, byCourse, d, progress } from './fixtures';

describe('completionRatio / toPercent', () => {
  it('is 0 for a course with no lessons instead of NaN', () =>
    expect(completionRatio(0, 0)).toBe(0));
  it('clamps to [0, 1]', () => {
    expect(completionRatio(15, 12)).toBe(1);
    expect(completionRatio(-1, 12)).toBe(0);
  });
  it('rounds to a whole percent for display only', () => expect(toPercent(10 / 12)).toBe(83));
});

describe('skill earned: course is at least 80% complete', () => {
  it('earns at exactly 80%', () => expect(isSkillEarned(completionRatio(4, 5))).toBe(true));
  it('earns at exactly 80% on awkward denominators', () =>
    expect(isSkillEarned(completionRatio(12, 15))).toBe(true));
  it('does not earn just below 80%', () =>
    expect(isSkillEarned(completionRatio(79, 100))).toBe(false));
  it('uses the named threshold', () => expect(RULES.SKILL_EARNED_MIN_RATIO).toBe(0.8));

  it('JavaScript Essentials at 10/12 (83%) earns javascript and frontend', () => {
    const earned = computeEarnedSkills(COURSES, AISHA);
    expect(earned.get('javascript')?.courseId).toBe('c2');
    expect(earned.get('frontend')).toBeDefined();
  });
  it('React Basics at 4/16 does not earn react', () => {
    expect(computeEarnedSkills(COURSES, AISHA).has('react')).toBe(false);
  });
  it('Rohan: SQL is earned, dashboards is not (3/12)', () => {
    const earned = computeEarnedSkills(COURSES, ROHAN);
    expect(earned.has('sql')).toBe(true);
    expect(earned.has('dashboards')).toBe(false);
  });
  it('a skill is earned once if any teaching course reaches the bar', () => {
    // frontend is taught by c1, c2 and c3; c1 alone is enough.
    const earned = computeEarnedSkills(COURSES, byCourse(progress('c1', 12, 12)));
    expect(earned.get('frontend')?.courseId).toBe('c1');
  });
});

describe('eligibility: all prerequisites complete', () => {
  it('a course with no prerequisites is always eligible', () => {
    expect(arePrerequisitesMet([], new Map())).toBe(true);
  });
  it('requires 100% by default, so 83% does not unlock React Basics', () => {
    expect(RULES.PREREQUISITE_COMPLETE_MIN_RATIO).toBe(1);
    expect(arePrerequisitesMet(['c2'], AISHA)).toBe(false);
  });
  it('is met once the prerequisite is fully complete', () => {
    expect(arePrerequisitesMet(['c4'], ROHAN)).toBe(true);
  });
  it('treats a prerequisite the learner never started as incomplete', () => {
    expect(arePrerequisitesMet(['c1'], new Map())).toBe(false);
  });
  it('needs every prerequisite, not just one', () => {
    const p = byCourse(progress('c1', 12, 12), progress('c2', 1, 12));
    expect(arePrerequisitesMet(['c1', 'c2'], p)).toBe(false);
  });
});

describe('at-risk: inactive for MORE than 3 days', () => {
  const now = d('2026-10-10T12:00:00Z');
  const row = (completed: number, last: string | null, enrolled = '2026-09-01T00:00:00Z') =>
    progress('c3', completed, 10, enrolled, last);

  it('is on-track just under 72 hours', () =>
    expect(courseStatus(row(4, '2026-10-07T12:00:01Z'), now).status).toBe('on-track'));
  it('is NOT at-risk at exactly 72 hours ("more than")', () =>
    expect(courseStatus(row(4, '2026-10-07T12:00:00Z'), now).status).toBe('on-track'));
  it('is at-risk one millisecond past 72 hours', () =>
    expect(courseStatus(row(4, '2026-10-07T11:59:59.999Z'), now).status).toBe('at-risk'));
  it('a completed course is never at-risk, however old', () =>
    expect(courseStatus(row(10, '2026-01-01T00:00:00Z'), now).status).toBe('completed'));
  it('measures from enrolment when nothing has been completed yet', () => {
    expect(courseStatus(row(0, null, '2026-10-01T00:00:00Z'), now).status).toBe('at-risk');
    expect(courseStatus(row(0, null, '2026-10-09T00:00:00Z'), now).status).toBe('on-track');
  });
  it('reports whole days inactive', () =>
    expect(courseStatus(row(4, '2026-10-05T11:00:00Z'), now).daysInactive).toBe(5));
  it('clamps activity timestamped in the future to zero', () =>
    expect(courseStatus(row(4, '2026-10-11T00:00:00Z'), now).hoursInactive).toBe(0));
});

describe('learner status rolls up the courses', () => {
  const st = (s: 'completed' | 'on-track' | 'at-risk') => ({ status: s }) as never;
  it('is idle with nothing in progress', () =>
    expect(learnerStatus([st('completed')])).toBe('idle'));
  it('is idle with no courses at all', () => expect(learnerStatus([])).toBe('idle'));
  it('is at-risk when any in-progress course is at-risk', () =>
    expect(learnerStatus([st('on-track'), st('at-risk')])).toBe('at-risk'));
  it('is on-track when every in-progress course is', () =>
    expect(learnerStatus([st('completed'), st('on-track')])).toBe('on-track'));
});
