import { z } from 'zod';

export const courseStatusSchema = z.enum(['completed', 'on-track', 'at-risk']);
export const learnerStatusSchema = z.enum(['on-track', 'at-risk', 'idle']);

/** ISO-8601 instant, e.g. 2026-10-06T10:00:00.000Z */
export const isoDateTime = z.string().datetime({ offset: true });

export const skillRefSchema = z.object({ slug: z.string(), name: z.string() });

export const activityBucketSchema = z.object({
  /** Local calendar date in the learner's centre timezone. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  count: z.number().int().nonnegative(),
});

export type CourseStatus = z.infer<typeof courseStatusSchema>;
export type LearnerStatus = z.infer<typeof learnerStatusSchema>;
export type SkillRef = z.infer<typeof skillRefSchema>;
export type ActivityBucket = z.infer<typeof activityBucketSchema>;
