import { z } from 'zod';
import { isoDateTime } from './common';
import { learnerSummarySchema } from './learner';

export const checkInKindSchema = z.enum(['note', 'nudge', 'call']);

export const checkInSchema = z.object({
  id: z.string(),
  studentId: z.string(),
  coach: z.object({ id: z.string(), name: z.string() }),
  kind: checkInKindSchema,
  note: z.string(),
  createdAt: isoDateTime,
});

export const createCheckInRequestSchema = z.object({
  kind: checkInKindSchema.default('note'),
  note: z.string().trim().min(1, 'Write a note').max(1000, 'Keep it under 1000 characters'),
});

export const riskQueueItemSchema = z.object({
  learner: learnerSummarySchema,
  /** Whole days since the stalest in-progress course saw activity. */
  daysInactive: z.number().int().nonnegative(),
  stalledCourse: z
    .object({ courseId: z.string(), title: z.string(), percent: z.number().int().min(0).max(100) })
    .nullable(),
  /** One line a coach can read without opening the learner. */
  reason: z.string(),
  lastCheckIn: z
    .object({
      note: z.string(),
      kind: checkInKindSchema,
      createdAt: isoDateTime,
      coachName: z.string(),
    })
    .nullable(),
});

export const riskQueueSchema = z.object({
  counts: z.object({ onTrack: z.number().int(), atRisk: z.number().int(), idle: z.number().int() }),
  /** Ordered most urgent first. Only at-risk learners appear here. */
  atRisk: z.array(riskQueueItemSchema),
});

export const transferRequestSchema = z.object({ toCenterId: z.string().min(1) });

export const transferResponseSchema = z.object({
  studentId: z.string(),
  fromCenterId: z.string(),
  toCenterId: z.string(),
  toCenterName: z.string(),
  movedAt: isoDateTime,
});

export type CheckInKind = z.infer<typeof checkInKindSchema>;
export type CheckIn = z.infer<typeof checkInSchema>;
export type CreateCheckInRequest = z.infer<typeof createCheckInRequestSchema>;
export type RiskQueueItem = z.infer<typeof riskQueueItemSchema>;
export type RiskQueue = z.infer<typeof riskQueueSchema>;
export type TransferRequest = z.infer<typeof transferRequestSchema>;
export type TransferResponse = z.infer<typeof transferResponseSchema>;
