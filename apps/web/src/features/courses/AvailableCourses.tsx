import { Lock, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, SectionHeader } from '@/components/ui/Card';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { errorMessage } from '@/lib/api';
import { pluralize } from '@/lib/format';
import { useAvailableCourses, useEnroll } from './api';

/** Not a catalogue: just "what could this learner enrol in right now, and what is blocking the rest". */
export function AvailableCourses({ studentId }: { studentId: string }) {
  const { data, isPending, error, refetch } = useAvailableCourses(studentId);
  const enroll = useEnroll(studentId);
  const { notify } = useToast();

  return (
    <Card aria-labelledby="available">
      <SectionHeader
        id="available"
        title="Enrol in a course"
        description="Courses a learner can join are listed first."
      />
      {isPending && <SkeletonCard />}
      {error && (
        <ErrorState error={error} onRetry={() => void refetch()} title="Could not load courses" />
      )}
      {data && data.length === 0 && (
        <EmptyState title="Enrolled in everything" description="There is nothing else to join." />
      )}

      {data && data.length > 0 && (
        <ul className="divide-y divide-line">
          {data.map((course) => {
            const busy = enroll.isPending && enroll.variables === course.courseId;
            return (
              <li
                key={course.courseId}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="font-medium text-ink">{course.title}</p>
                  <p className="text-xs text-ink-muted">
                    {pluralize(course.totalLessons, 'lesson')}
                  </p>
                </div>
                {course.eligible ? (
                  <Button
                    size="sm"
                    icon={<Plus className="size-4" aria-hidden />}
                    loading={busy}
                    aria-label={`Enroll in ${course.title}`}
                    onClick={() =>
                      enroll.mutate(course.courseId, {
                        onSuccess: () => notify(`Enrolled in ${course.title}`),
                        onError: (e) => notify(errorMessage(e), 'error'),
                      })
                    }
                  >
                    Enroll
                  </Button>
                ) : (
                  <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                    <Lock className="size-3.5" aria-hidden />
                    Finish {course.missingPrerequisites.map((p) => p.title).join(' and ')} first
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
