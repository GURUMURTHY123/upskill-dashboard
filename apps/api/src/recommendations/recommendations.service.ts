import { Injectable } from '@nestjs/common';
import { recommendNext } from '@upskill/domain';
import type { RecommendationResponse } from '@upskill/contracts';
import { ClockService } from '../common/clock/clock.service';
import { LearningService } from '../learning/learning.service';

@Injectable()
export class RecommendationsService {
  constructor(
    private readonly learning: LearningService,
    private readonly clock: ClockService,
  ) {}

  async forStudent(studentId: string): Promise<RecommendationResponse> {
    const { catalog, snapshot } = await this.learning.forStudent(studentId, this.clock.now());
    const r = recommendNext({
      goals: snapshot.goals,
      courses: catalog.courses,
      progress: snapshot.progress,
      enrolledCourseIds: new Set(snapshot.progress.keys()),
      skillNames: catalog.skillNames,
    });
    if (!r) return { recommendation: null };

    return {
      recommendation: {
        courseId: r.courseId,
        courseTitle: r.courseTitle,
        enrolled: r.enrolled,
        remainingLessons: r.remainingLessons,
        kind: r.kind,
        goal: r.goal,
        goalName: r.goal ? (catalog.skillNames[r.goal] ?? r.goal) : '',
        target: r.target,
        hops: r.hops,
        reason: r.reason,
      },
    };
  }
}
