import { Injectable } from '@nestjs/common';
import type { RiskQueue, RiskQueueItem } from '@upskill/contracts';
import { ClockService } from '../common/clock/clock.service';
import { Principal } from '../common/types/principal';
import { LearningService } from '../learning/learning.service';
import { buildCourseViews, buildSummary } from '../learning/mappers';
import { PrismaService } from '../prisma/prisma.service';
import { describeRisk, stalledCourses } from './risk';

@Injectable()
export class RiskQueueService {
  constructor(
    private readonly learning: LearningService,
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  /**
   * Who needs a coach's attention, most urgent first. Only at-risk learners are
   * listed; the counts cover everyone in the center so the header tells the whole story.
   */
  async forCenter(principal: Principal): Promise<RiskQueue> {
    const now = this.clock.now();
    const { catalog, snapshots } = await this.learning.forCenter(principal, now);

    const entries = snapshots.map((snapshot) => {
      const views = buildCourseViews(snapshot, catalog, now);
      return {
        views,
        summary: buildSummary(snapshot, catalog, now, principal.centerTimezone, views),
      };
    });

    const atRisk = entries.filter((e) => e.summary.status === 'at-risk');
    const lastNotes = await this.latestCheckIns(
      principal.centerId,
      atRisk.map((e) => e.summary.id),
    );

    const items: Array<RiskQueueItem & { hours: number }> = atRisk.map(({ views, summary }) => {
      const stalled = stalledCourses(views);
      const worst = stalled[0];
      return {
        learner: summary,
        daysInactive: worst?.row.daysInactive ?? 0,
        stalledCourse: worst
          ? { courseId: worst.row.courseId, title: worst.row.title, percent: worst.row.percent }
          : null,
        reason: describeRisk(stalled),
        lastCheckIn: lastNotes.get(summary.id) ?? null,
        hours: worst?.hoursInactive ?? 0,
      };
    });
    items.sort((a, b) => b.hours - a.hours || a.learner.name.localeCompare(b.learner.name));

    const count = (status: string) => entries.filter((e) => e.summary.status === status).length;
    return {
      counts: { onTrack: count('on-track'), atRisk: count('at-risk'), idle: count('idle') },
      atRisk: items.map(({ hours: _hours, ...item }) => item),
    };
  }

  /** The latest note per learner, from THIS center only: notes do not follow a learner to a new center. */
  private async latestCheckIns(
    centerId: string,
    studentIds: string[],
  ): Promise<Map<string, NonNullable<RiskQueueItem['lastCheckIn']>>> {
    if (studentIds.length === 0) return new Map();
    const rows = await this.prisma.coachCheckIn.findMany({
      where: { centerId, studentId: { in: studentIds } },
      orderBy: { createdAt: 'desc' },
      distinct: ['studentId'],
      include: { coach: { select: { name: true } } },
    });
    return new Map(
      rows.map((r) => [
        r.studentId,
        {
          note: r.note,
          kind: r.kind,
          createdAt: r.createdAt.toISOString(),
          coachName: r.coach.name,
        },
      ]),
    );
  }
}
