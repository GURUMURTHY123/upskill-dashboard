import type { StudentCourse } from '@upskill/contracts';
import { Clock, Lock } from 'lucide-react';
import { StatusBadge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { inactivityLabel, pluralize } from '@/lib/format';

const TONE = { completed: 'brand', 'on-track': 'success', 'at-risk': 'warning' } as const;

export function CourseCard({ course }: { course: StudentCourse }) {
  const waitingOn = course.prerequisites.filter((p) => !p.complete).map((p) => p.title);

  return (
    <article className="rounded-xl border border-line bg-surface p-4" aria-label={course.title}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold text-ink">{course.title}</h3>
          <ul aria-label="Skills taught" className="mt-1.5 flex flex-wrap gap-1.5">
            {course.skills.map((s) => (
              <li
                key={s.slug}
                className="rounded-md bg-surface-sunken px-2 py-0.5 text-xs text-ink-soft"
              >
                {s.name}
              </li>
            ))}
          </ul>
        </div>
        <StatusBadge status={course.status} />
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-baseline justify-between text-sm">
          <span className="tabular font-semibold text-ink">{course.percent}% complete</span>
          <span className="tabular text-ink-muted">
            {course.completedLessons} of {pluralize(course.totalLessons, 'lesson')}
          </span>
        </div>
        <ProgressBar
          value={course.percent}
          tone={TONE[course.status]}
          label={`${course.title} progress`}
        />
      </div>

      {course.status === 'at-risk' && (
        <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-warning-ink">
          <Clock className="size-4" aria-hidden />
          {inactivityLabel(course.daysInactive)}. Worth a check-in.
        </p>
      )}
      {course.status === 'on-track' && (
        <p className="mt-3 text-xs text-ink-muted">{inactivityLabel(course.daysInactive)}</p>
      )}

      {!course.prerequisitesMet && course.status !== 'completed' && (
        <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-surface-sunken px-3 py-2 text-xs text-ink-soft">
          <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>
            Enrolled ahead of the prerequisite. Finish {waitingOn.join(' and ')} to unlock the rest.
          </span>
        </p>
      )}
    </article>
  );
}
