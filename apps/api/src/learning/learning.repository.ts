import { Injectable } from '@nestjs/common';
import type { ProgressFacts } from '@upskill/domain';
import { PrismaService } from '../prisma/prisma.service';
import { Catalog, LearnerSnapshot } from './learning.types';

const DAY_MS = 86_400_000;
/** A little wider than 7 days so a timezone offset can never clip the window. */
const ACTIVITY_LOOKBACK_DAYS = 9;

/**
 * The only place that turns database rows into the plain facts the domain rules use.
 * Keeping this seam narrow is what lets the rules stay free of Prisma.
 */
@Injectable()
export class LearningRepository {
  constructor(private readonly prisma: PrismaService) {}

  async loadCatalog(): Promise<Catalog> {
    const [courses, skills] = await Promise.all([
      this.prisma.course.findMany({
        orderBy: { id: 'asc' },
        include: {
          skills: { include: { skill: true } },
          prerequisites: true,
          _count: { select: { lessons: true } },
        },
      }),
      this.prisma.skill.findMany(),
    ]);

    const facts = courses.map((c) => ({
      id: c.id,
      title: c.title,
      skills: c.skills.map((s) => s.skill.slug).sort(),
      prerequisites: c.prerequisites.map((p) => p.prerequisiteId).sort(),
      totalLessons: c._count.lessons,
    }));
    return {
      courses: facts,
      byId: new Map(facts.map((c) => [c.id, c])),
      skillNames: Object.fromEntries(skills.map((s) => [s.slug, s.name])),
    };
  }

  /** Ids of the learners who currently belong to a center, in name order. */
  async studentIdsInCenter(centerId: string): Promise<string[]> {
    const rows = await this.prisma.studentCenterMembership.findMany({
      where: { centerId, leftAt: null },
      select: { studentId: true },
      orderBy: { student: { name: 'asc' } },
    });
    return rows.map((r) => r.studentId);
  }

  async loadSnapshots(
    studentIds: string[],
    now: Date,
    catalog: Catalog,
  ): Promise<Map<string, LearnerSnapshot>> {
    if (studentIds.length === 0) return new Map();
    const windowStart = new Date(now.getTime() - ACTIVITY_LOOKBACK_DAYS * DAY_MS);

    // Three queries for any number of learners, not three per learner.
    const [students, perEnrollment, recent] = await Promise.all([
      this.prisma.student.findMany({
        where: { id: { in: studentIds } },
        include: {
          goals: { include: { skill: true } },
          enrollments: true,
          // The most recently closed membership is where they came from.
          memberships: {
            where: { leftAt: { not: null } },
            orderBy: { leftAt: 'desc' },
            take: 1,
            select: { leftAt: true, center: { select: { name: true } } },
          },
        },
      }),
      this.prisma.lessonCompletion.groupBy({
        by: ['enrollmentId'],
        where: { enrollment: { studentId: { in: studentIds } } },
        _count: { _all: true },
        _max: { completedAt: true },
      }),
      this.prisma.lessonCompletion.findMany({
        where: { completedAt: { gte: windowStart }, enrollment: { studentId: { in: studentIds } } },
        select: { completedAt: true, enrollment: { select: { studentId: true } } },
      }),
    ]);

    const stats = new Map(
      perEnrollment.map((g) => [
        g.enrollmentId,
        { count: g._count._all, last: g._max.completedAt },
      ]),
    );
    const recentByStudent = new Map<string, Date[]>();
    for (const r of recent) {
      const list = recentByStudent.get(r.enrollment.studentId) ?? [];
      list.push(r.completedAt);
      recentByStudent.set(r.enrollment.studentId, list);
    }

    return new Map(
      students.map((s) => {
        const progress = new Map<string, ProgressFacts>();
        for (const e of s.enrollments) {
          const course = catalog.byId.get(e.courseId);
          if (!course) continue;
          const stat = stats.get(e.id);
          progress.set(e.courseId, {
            courseId: e.courseId,
            completedLessons: stat?.count ?? 0,
            totalLessons: course.totalLessons,
            enrolledAt: e.enrolledAt,
            lastActivityAt: stat?.last ?? null,
          });
        }
        const snapshot: LearnerSnapshot = {
          id: s.id,
          name: s.name,
          goals: s.goals.map((g) => g.skill.slug).sort(),
          progress,
          recentCompletions: recentByStudent.get(s.id) ?? [],
          movedFrom: s.memberships[0]?.leftAt
            ? { centerName: s.memberships[0].center.name, movedAt: s.memberships[0].leftAt }
            : null,
        };
        return [s.id, snapshot] as const;
      }),
    );
  }
}
