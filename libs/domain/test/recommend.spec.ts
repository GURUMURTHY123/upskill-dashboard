import { recommendNext } from '../src';
import { AISHA, COURSES, PRIYA, ROHAN, byCourse, progress } from './fixtures';

const enrolled = (m: ReturnType<typeof byCourse>) => new Set(m.keys());
const run = (goals: string[], p: ReturnType<typeof byCourse>) =>
  recommendNext({ goals, courses: COURSES, progress: p, enrolledCourseIds: enrolled(p) });

describe('recommendNext on the seed learners', () => {
  it('Aisha: finish JavaScript Essentials to unlock React Basics', () => {
    const r = run(['react', 'frontend'], AISHA)!;
    expect(r.courseId).toBe('c2');
    expect(r.kind).toBe('unlock');
    expect(r.target.courseId).toBe('c3');
    expect(r.goal).toBe('react');
    expect(r.remainingLessons).toBe(2);
    expect(r.reason).toMatch(/JavaScript Essentials/);
    expect(r.reason).toMatch(/2 lessons left/);
    expect(r.reason).toMatch(/React Basics/);
    expect(r.reason).toMatch(/react/);
  });

  it('Rohan: continue Building Dashboards', () => {
    const r = run(['sql', 'dashboards'], ROHAN)!;
    expect(r.courseId).toBe('c5');
    expect(r.kind).toBe('continue');
    expect(r.goal).toBe('dashboards');
    expect(r.remainingLessons).toBe(9);
    expect(r.enrolled).toBe(true);
  });

  it('Priya: continue User Research 101', () => {
    const r = run(['product', 'user-research'], PRIYA)!;
    expect(r.courseId).toBe('c6');
    expect(r.kind).toBe('continue');
  });
});

describe('recommendNext rules', () => {
  it('never recommends a course the learner is not eligible for', () => {
    // Nothing done: React Basics is the goal but is two steps away. Start at the root.
    const r = run(['react'], new Map())!;
    expect(r.courseId).toBe('c1');
    expect(r.kind).toBe('unlock');
    expect(r.hops).toBe(2);
    expect(r.enrolled).toBe(false);
  });

  it('recommends a not-enrolled course when it is directly eligible', () => {
    const r = run(['sql'], new Map())!;
    expect(r.courseId).toBe('c4');
    expect(r.kind).toBe('start');
    expect(r.enrolled).toBe(false);
  });

  it('skips goals that are already earned', () => {
    // frontend is earned; only react remains.
    const r = run(['frontend', 'react'], AISHA)!;
    expect(r.goal).toBe('react');
  });

  it('prefers the shorter path when two goals compete', () => {
    // sql is one step away (c4, eligible); react is two (c1 then c2 then c3).
    const r = run(['react', 'sql'], new Map())!;
    expect(r.courseId).toBe('c4');
  });

  it('falls back to an eligible new course when every goal is earned', () => {
    const done = byCourse(progress('c4', 10, 10));
    const r = run(['sql'], done)!;
    expect(r.kind).toBe('explore');
    expect(['c1', 'c6', 'c5']).toContain(r.courseId);
  });

  it('returns null when there is nothing left to suggest', () => {
    const all = byCourse(...COURSES.map((c) => progress(c.id, c.totalLessons, c.totalLessons)));
    expect(run(['react'], all)).toBeNull();
  });

  it('is deterministic', () => {
    expect(run(['react', 'sql'], new Map())).toEqual(run(['react', 'sql'], new Map()));
  });

  it('survives a prerequisite cycle without hanging', () => {
    const cyclic = [
      { id: 'a', title: 'A', skills: ['x'], prerequisites: ['b'], totalLessons: 4 },
      { id: 'b', title: 'B', skills: ['y'], prerequisites: ['a'], totalLessons: 4 },
    ];
    expect(() =>
      recommendNext({
        goals: ['x'],
        courses: cyclic,
        progress: new Map(),
        enrolledCourseIds: new Set(),
      }),
    ).not.toThrow();
  });
});
