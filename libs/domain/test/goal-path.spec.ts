import { buildGoalPaths } from '../src';
import { AISHA, COURSES, ROHAN } from './fixtures';

describe('buildGoalPaths', () => {
  it('lays out the prerequisite chain for react with a state per step', () => {
    const [react] = buildGoalPaths({ goals: ['react'], courses: COURSES, progress: AISHA });
    expect(react!.earned).toBe(false);
    expect(react!.nodes.map((n) => n.courseId)).toEqual(['c1', 'c2', 'c3']);
    expect(react!.nodes.map((n) => n.state)).toEqual(['completed', 'in-progress', 'locked']);
  });

  it('orders prerequisites before the courses that need them', () => {
    const [p] = buildGoalPaths({ goals: ['react'], courses: COURSES, progress: new Map() });
    const ids = p!.nodes.map((n) => n.courseId);
    expect(ids.indexOf('c1')).toBeLessThan(ids.indexOf('c2'));
    expect(ids.indexOf('c2')).toBeLessThan(ids.indexOf('c3'));
  });

  it('marks a course with met prerequisites and no progress as ready', () => {
    const [p] = buildGoalPaths({ goals: ['sql'], courses: COURSES, progress: new Map() });
    expect(p!.nodes[0]!.state).toBe('ready');
  });

  it('reports an earned goal and which course earned it', () => {
    const [sql] = buildGoalPaths({ goals: ['sql'], courses: COURSES, progress: ROHAN });
    expect(sql!.earned).toBe(true);
    expect(sql!.earnedBy?.courseId).toBe('c4');
  });

  it('returns one path per goal, in goal order', () => {
    const paths = buildGoalPaths({
      goals: ['sql', 'dashboards'],
      courses: COURSES,
      progress: ROHAN,
    });
    expect(paths.map((p) => p.skill)).toEqual(['sql', 'dashboards']);
  });

  it('gives an unknown goal an empty path instead of throwing', () => {
    const [p] = buildGoalPaths({ goals: ['nonexistent'], courses: COURSES, progress: new Map() });
    expect(p!.nodes).toEqual([]);
    expect(p!.earned).toBe(false);
  });
});
