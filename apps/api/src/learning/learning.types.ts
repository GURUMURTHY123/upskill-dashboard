import type { CourseFacts, ProgressFacts } from '@upskill/domain';

/** The shared catalogue: identical for every center. */
export interface Catalog {
  courses: CourseFacts[];
  byId: Map<string, CourseFacts>;
  /** slug -> display name */
  skillNames: Record<string, string>;
}

/** Everything the rules need to know about one learner, loaded from the database. */
export interface LearnerSnapshot {
  id: string;
  name: string;
  /** Goal skill slugs. */
  goals: string[];
  /** One entry per enrolled course. */
  progress: Map<string, ProgressFacts>;
  /** Lesson completion instants from the last few days, for the activity window. */
  recentCompletions: Date[];
  /** The center they left most recently, if they have ever moved. */
  movedFrom: { centerName: string; movedAt: Date } | null;
}
