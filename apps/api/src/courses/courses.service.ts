import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { arePrerequisitesMet, isCourseComplete, ratioOf } from '@upskill/domain';
import type { AvailableCourse, StudentCourse } from '@upskill/contracts';
import { ClockService } from '../common/clock/clock.service';
import { LearningService } from '../learning/learning.service';
import { buildAvailableCourses, buildCourseViews } from '../learning/mappers';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CoursesService {
  constructor(
    private readonly learning: LearningService,
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  /** "My courses": percent complete and on-track / at-risk for each enrolment. */
  async enrolled(studentId: string): Promise<StudentCourse[]> {
    const now = this.clock.now();
    const { catalog, snapshot } = await this.learning.forStudent(studentId, now);
    return buildCourseViews(snapshot, catalog, now).map((v) => v.row);
  }

  async available(studentId: string): Promise<AvailableCourse[]> {
    const { catalog, snapshot } = await this.learning.forStudent(studentId, this.clock.now());
    return buildAvailableCourses(snapshot, catalog);
  }

  /**
   * Enrol a learner. The rules, in order:
   *   1. the course exists
   *   2. not already enrolled
   *   3. every prerequisite is complete
   * A concurrent double-submit is caught by the unique (student, course) index and
   * surfaces as 409 through the exception filter, so no check-then-insert race.
   */
  async enroll(studentId: string, courseId: string): Promise<StudentCourse> {
    const now = this.clock.now();
    const { catalog, snapshot } = await this.learning.forStudent(studentId, now);

    const course = catalog.byId.get(courseId);
    if (!course) throw new NotFoundException('That course does not exist.');
    if (snapshot.progress.has(courseId))
      throw new ConflictException(`Already enrolled in ${course.title}.`);

    if (!arePrerequisitesMet(course.prerequisites, snapshot.progress)) {
      const missing = course.prerequisites
        .filter((id) => !isCourseComplete(ratioOf(snapshot.progress.get(id))))
        .map((id) => catalog.byId.get(id)?.title ?? id);
      throw new UnprocessableEntityException(
        `Not eligible yet. Complete ${missing.join(' and ')} first.`,
      );
    }

    await this.prisma.enrollment.create({ data: { studentId, courseId, enrolledAt: now } });

    const fresh = await this.learning.forStudent(studentId, now);
    const view = buildCourseViews(fresh.snapshot, fresh.catalog, now).find(
      (v) => v.row.courseId === courseId,
    );
    return view!.row;
  }
}
