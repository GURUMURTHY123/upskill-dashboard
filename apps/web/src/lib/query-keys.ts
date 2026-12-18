/** One place for every cache key, so a mutation can invalidate exactly what it changed. */
export const keys = {
  learners: ['learners'] as const,
  /** Prefix: invalidating this refreshes everything about one learner. */
  learner: (id: string) => ['learner', id] as const,
  courses: (id: string) => ['learner', id, 'courses'] as const,
  available: (id: string) => ['learner', id, 'available'] as const,
  recommendation: (id: string) => ['learner', id, 'recommendation'] as const,
  path: (id: string) => ['learner', id, 'path'] as const,
  checkIns: (id: string) => ['learner', id, 'check-ins'] as const,
  riskQueue: ['risk-queue'] as const,
  centers: ['centers'] as const,
};
