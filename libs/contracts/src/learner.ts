import { z } from 'zod';
import {
  activityBucketSchema,
  courseStatusSchema,
  isoDateTime,
  learnerStatusSchema,
  skillRefSchema,
} from './common';

export const earnedSkillSchema = skillRefSchema.extend({
  courseId: z.string(),
  courseTitle: z.string(),
});

/** What the student picker, the queue and the profile header all need. */
export const learnerSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  goals: z.array(skillRefSchema),
  earnedSkills: z.array(earnedSkillSchema),
  /** Distinct days with at least one lesson, last 7 days. */
  activeDaysLast7: z.number().int().min(0).max(7),
  /** Lessons per day, oldest first. Drives the sparkline. */
  activity: z.array(activityBucketSchema).length(7),
  status: learnerStatusSchema,
  enrolledCourseCount: z.number().int().nonnegative(),
  /** The center they were in before this one, if they have moved. Their progress came with them. */
  movedFrom: z.object({ centerName: z.string(), movedAt: isoDateTime }).nullable(),
});

export const prerequisiteRefSchema = z.object({
  courseId: z.string(),
  title: z.string(),
  complete: z.boolean(),
});

export const studentCourseSchema = z.object({
  courseId: z.string(),
  title: z.string(),
  skills: z.array(skillRefSchema),
  completedLessons: z.number().int().nonnegative(),
  totalLessons: z.number().int().positive(),
  percent: z.number().int().min(0).max(100),
  status: courseStatusSchema,
  daysInactive: z.number().int().nonnegative(),
  enrolledAt: isoDateTime,
  lastActivityAt: isoDateTime.nullable(),
  prerequisites: z.array(prerequisiteRefSchema),
  /** False means the learner is enrolled ahead of finishing a prerequisite. */
  prerequisitesMet: z.boolean(),
});

export const availableCourseSchema = z.object({
  courseId: z.string(),
  title: z.string(),
  skills: z.array(skillRefSchema),
  totalLessons: z.number().int().positive(),
  eligible: z.boolean(),
  missingPrerequisites: z.array(z.object({ courseId: z.string(), title: z.string() })),
});

export const recommendationSchema = z.object({
  courseId: z.string(),
  courseTitle: z.string(),
  enrolled: z.boolean(),
  remainingLessons: z.number().int().nonnegative(),
  kind: z.enum(['continue', 'start', 'unlock', 'explore']),
  goal: z.string(),
  goalName: z.string(),
  target: z.object({ courseId: z.string(), title: z.string() }),
  hops: z.number().int().nonnegative(),
  reason: z.string(),
});

export const recommendationResponseSchema = z.object({
  recommendation: recommendationSchema.nullable(),
});

export const pathNodeSchema = z.object({
  courseId: z.string(),
  title: z.string(),
  percent: z.number().int().min(0).max(100),
  state: z.enum(['completed', 'in-progress', 'ready', 'locked']),
  prerequisiteIds: z.array(z.string()),
  teachesGoal: z.boolean(),
});

export const goalPathSchema = z.object({
  skill: z.string(),
  skillName: z.string(),
  earned: z.boolean(),
  earnedBy: z.object({ courseId: z.string(), title: z.string() }).nullable(),
  nodes: z.array(pathNodeSchema),
});

export const enrollRequestSchema = z.object({ courseId: z.string().min(1) });

export type EarnedSkill = z.infer<typeof earnedSkillSchema>;
export type LearnerSummary = z.infer<typeof learnerSummarySchema>;
export type StudentCourse = z.infer<typeof studentCourseSchema>;
export type AvailableCourse = z.infer<typeof availableCourseSchema>;
export type Recommendation = z.infer<typeof recommendationSchema>;
export type RecommendationResponse = z.infer<typeof recommendationResponseSchema>;
export type PathNode = z.infer<typeof pathNodeSchema>;
export type GoalPath = z.infer<typeof goalPathSchema>;
export type EnrollRequest = z.infer<typeof enrollRequestSchema>;
