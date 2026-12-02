import type { CourseView } from '../learning/mappers';
import { describeRisk, stalledCourses } from './risk';

const view = (
  title: string,
  status: CourseView['status'],
  hours: number,
  percent = 25,
): CourseView => ({
  status,
  hoursInactive: hours,
  row: {
    courseId: title,
    title,
    percent,
    daysInactive: Math.floor(hours / 24),
    status,
  } as CourseView['row'],
});

describe('stalledCourses', () => {
  it('keeps only at-risk courses, stalest first', () => {
    const out = stalledCourses([
      view('A', 'at-risk', 100),
      view('B', 'on-track', 500),
      view('C', 'at-risk', 200),
      view('D', 'completed', 900),
    ]);
    expect(out.map((v) => v.row.title)).toEqual(['C', 'A']);
  });
});

describe('describeRisk', () => {
  it('names the stalest course, the days and the progress', () => {
    expect(describeRisk([view('Building Dashboards', 'at-risk', 7 * 24 + 5, 25)])).toBe(
      'No activity in Building Dashboards for 7 days; 25% complete.',
    );
  });
  it('uses the singular for one day', () => {
    expect(describeRisk([view('X', 'at-risk', 30)])).toMatch(/for 1 day;/);
  });
  it('mentions the other stalled courses', () => {
    expect(describeRisk([view('A', 'at-risk', 200), view('B', 'at-risk', 100)])).toMatch(
      /1 other course is also stalled/,
    );
    expect(
      describeRisk([
        view('A', 'at-risk', 300),
        view('B', 'at-risk', 200),
        view('C', 'at-risk', 100),
      ]),
    ).toMatch(/2 other courses are also stalled/);
  });
  it('says on track when nothing is stalled', () => expect(describeRisk([])).toBe('On track.'));
});
