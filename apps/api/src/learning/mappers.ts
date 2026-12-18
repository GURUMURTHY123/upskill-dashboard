import {
  activeDays,
  activityBuckets,
  arePrerequisitesMet,
  computeEarnedSkills,
  courseStatus,
  isCourseComplete,
  learnerStatus,
  ratioOf,
} from '@upskill/domain';
import type { AvailableCourse, LearnerSummary, SkillRef, StudentCourse } from '@upskill/contracts';
import { Catalog, LearnerSnapshot } from './learning.types';

/** A course row plus the precise inactivity the queue sorts by (the contract only carries whole days). */
export interface CourseView {
  row: StudentCourse;
  status: StudentCourse['status'];
  hoursInactive: number;
}

export const skillRef = (catalog: Catalog, slug: string): SkillRef => ({
  slug,
  name: catalog.skillNames[slug] ?? slug,
});

/** Pure: domain rules in, contract-shaped data out. No database, no framework, fast to test. */
export function buildCourseViews(
  snapshot: LearnerSnapshot,
  catalog: Catalog,
  now: Date,
): CourseView[] {
  return [...snapshot.progress.values()]
    .sort(
      (a, b) =>
        a.enrolledAt.getTime() - b.enrolledAt.getTime() || a.courseId.localeCompare(b.courseId),
    )
    .flatMap((p): CourseView[] => {
      const course = catalog.byId.get(p.courseId);
      if (!course) return [];
      const st = courseStatus(p, now);
      return [
        {
          status: st.status,
          hoursInactive: st.hoursInactive,
          row: {
            courseId: course.id,
            title: course.title,
            skills: course.skills.map((s) => skillRef(catalog, s)),
            completedLessons: p.completedLessons,
            totalLessons: p.totalLessons,
            percent: st.percent,
            status: st.status,
            // A finished course has no "inactivity" worth showing.
            daysInactive: st.status === 'completed' ? 0 : st.daysInactive,
            enrolledAt: p.enrolledAt.toISOString(),
            lastActivityAt: p.lastActivityAt?.toISOString() ?? null,
            prerequisites: course.prerequisites.map((id) => ({
              courseId: id,
              title: catalog.byId.get(id)?.title ?? id,
              complete: isCourseComplete(ratioOf(snapshot.progress.get(id))),
            })),
            prerequisitesMet: arePrerequisitesMet(course.prerequisites, snapshot.progress),
          },
        },
      ];
    });
}

export function buildSummary(
  snapshot: LearnerSnapshot,
  catalog: Catalog,
  now: Date,
  timeZone: string,
  views: CourseView[] = buildCourseViews(snapshot, catalog, now),
): LearnerSummary {
  const earned = [...computeEarnedSkills(catalog.courses, snapshot.progress).values()];
  const activity = activityBuckets(snapshot.recentCompletions, now, timeZone);

  return {
    id: snapshot.id,
    name: snapshot.name,
    goals: snapshot.goals.map((g) => skillRef(catalog, g)),
    earnedSkills: earned
      .map((e) => ({
        ...skillRef(catalog, e.skill),
        courseId: e.courseId,
        courseTitle: e.courseTitle,
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    activeDaysLast7: activeDays(activity),
    activity,
    status: learnerStatus(views.map((v) => ({ status: v.status }))),
    enrolledCourseCount: views.length,
    movedFrom: snapshot.movedFrom
      ? {
          centerName: snapshot.movedFrom.centerName,
          movedAt: snapshot.movedFrom.movedAt.toISOString(),
        }
      : null,
  };
}

/** Courses the learner is not enrolled in, eligible ones first. This is not a catalogue: it is "what can I enrol in". */
export function buildAvailableCourses(
  snapshot: LearnerSnapshot,
  catalog: Catalog,
): AvailableCourse[] {
  return catalog.courses
    .filter((c) => !snapshot.progress.has(c.id))
    .map((c): AvailableCourse => {
      const missing = c.prerequisites.filter(
        (id) => !isCourseComplete(ratioOf(snapshot.progress.get(id))),
      );
      return {
        courseId: c.id,
        title: c.title,
        skills: c.skills.map((s) => skillRef(catalog, s)),
        totalLessons: c.totalLessons,
        eligible: arePrerequisitesMet(c.prerequisites, snapshot.progress),
        missingPrerequisites: missing.map((id) => ({
          courseId: id,
          title: catalog.byId.get(id)?.title ?? id,
        })),
      };
    })
    .sort(
      (a, b) => Number(b.eligible) - Number(a.eligible) || a.courseId.localeCompare(b.courseId),
    );
}
