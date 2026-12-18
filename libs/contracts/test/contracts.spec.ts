import {
  createCheckInRequestSchema,
  enrollRequestSchema,
  learnerSummarySchema,
  loginRequestSchema,
} from '../src';

describe('request schemas', () => {
  it('normalises the login email', () => {
    expect(loginRequestSchema.parse({ email: '  Coach@Example.COM ', password: 'x' }).email).toBe(
      'coach@example.com',
    );
  });
  it('rejects a malformed email', () => {
    expect(loginRequestSchema.safeParse({ email: 'nope', password: 'x' }).success).toBe(false);
  });
  it('rejects an empty enrol body', () => {
    expect(enrollRequestSchema.safeParse({}).success).toBe(false);
    expect(enrollRequestSchema.safeParse({ courseId: '' }).success).toBe(false);
  });
  it('check-ins default to a note, trim, and reject blanks', () => {
    expect(createCheckInRequestSchema.parse({ note: '  hi  ' })).toEqual({
      kind: 'note',
      note: 'hi',
    });
    expect(createCheckInRequestSchema.safeParse({ note: '   ' }).success).toBe(false);
    expect(createCheckInRequestSchema.safeParse({ note: 'x'.repeat(1001) }).success).toBe(false);
  });
});

describe('learnerSummarySchema', () => {
  const base = {
    id: 's1',
    name: 'A',
    goals: [],
    earnedSkills: [],
    status: 'on-track',
    enrolledCourseCount: 0,
    movedFrom: null,
    activeDaysLast7: 0,
    activity: Array.from({ length: 7 }, (_, i) => ({ date: `2026-10-0${i + 1}`, count: 0 })),
  };
  it('accepts a well-formed summary', () =>
    expect(learnerSummarySchema.safeParse(base).success).toBe(true));
  it('insists on exactly seven activity days', () =>
    expect(
      learnerSummarySchema.safeParse({ ...base, activity: base.activity.slice(1) }).success,
    ).toBe(false));
  it('rejects more than seven active days', () =>
    expect(learnerSummarySchema.safeParse({ ...base, activeDaysLast7: 8 }).success).toBe(false));
});
