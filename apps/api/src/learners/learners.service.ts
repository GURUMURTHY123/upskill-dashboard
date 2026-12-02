import { Injectable } from '@nestjs/common';
import { buildGoalPaths } from '@upskill/domain';
import type { GoalPath, LearnerSummary } from '@upskill/contracts';
import { ClockService } from '../common/clock/clock.service';
import { Principal } from '../common/types/principal';
import { LearningService } from '../learning/learning.service';
import { buildSummary } from '../learning/mappers';

@Injectable()
export class LearnersService {
  constructor(
    private readonly learning: LearningService,
    private readonly clock: ClockService,
  ) {}

  /** The student picker: every learner in the coach's center. */
  async list(principal: Principal): Promise<LearnerSummary[]> {
    const now = this.clock.now();
    const { catalog, snapshots } = await this.learning.forCenter(principal, now);
    return snapshots.map((s) => buildSummary(s, catalog, now, principal.centerTimezone));
  }

  async get(principal: Principal, studentId: string): Promise<LearnerSummary> {
    const now = this.clock.now();
    const { catalog, snapshot } = await this.learning.forStudent(studentId, now);
    return buildSummary(snapshot, catalog, now, principal.centerTimezone);
  }

  /** Path to goal: for each of the learner's goals, the courses in order and where they stand. */
  async paths(studentId: string): Promise<GoalPath[]> {
    const { catalog, snapshot } = await this.learning.forStudent(studentId, this.clock.now());
    return buildGoalPaths({
      goals: snapshot.goals,
      courses: catalog.courses,
      progress: snapshot.progress,
      skillNames: catalog.skillNames,
    }).map((p) => ({
      skill: p.skill,
      skillName: p.skillName,
      earned: p.earned,
      earnedBy: p.earnedBy,
      nodes: p.nodes.map((n) => ({
        courseId: n.courseId,
        title: n.title,
        percent: n.percent,
        state: n.state,
        prerequisiteIds: n.prerequisiteIds,
        teachesGoal: n.teachesGoal,
      })),
    }));
  }
}
