import type { CourseView } from '../learning/mappers';

/** The at-risk courses for a learner, stalest first. */
export function stalledCourses(views: CourseView[]): CourseView[] {
  return views
    .filter((v) => v.status === 'at-risk')
    .sort((a, b) => b.hoursInactive - a.hoursInactive);
}

/** One line a coach can act on without opening the learner. */
export function describeRisk(stalled: CourseView[]): string {
  const worst = stalled[0];
  if (!worst) return 'On track.';
  const { title, daysInactive, percent } = worst.row;
  const days = `${daysInactive} ${daysInactive === 1 ? 'day' : 'days'}`;
  const others = stalled.length - 1;
  const extra =
    others > 0
      ? ` ${others} other ${others === 1 ? 'course is' : 'courses are'} also stalled.`
      : '';
  return `No activity in ${title} for ${days}; ${percent}% complete.${extra}`;
}
