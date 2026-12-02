import { ArrowRight, CircleCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, SectionHeader } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { errorMessage } from '@/lib/api';
import { pluralize } from '@/lib/format';
import { useEnroll } from '@/features/courses/api';
import { useRecommendation } from './api';

/** One top course and a short reason, built from the learner's goals and the prerequisite chain. */
export function RecommendationCard({ studentId }: { studentId: string }) {
  const { data, isPending, error, refetch } = useRecommendation(studentId);
  const enroll = useEnroll(studentId);
  const { notify } = useToast();

  const onEnroll = (courseId: string, title: string) =>
    enroll.mutate(courseId, {
      onSuccess: () => notify(`Enrolled in ${title}`),
      onError: (e) => notify(errorMessage(e), 'error'),
    });

  const reco = data?.recommendation;

  return (
    <Card
      aria-labelledby="recommended"
      className="border-brand/30 bg-linear-to-br from-brand-soft/60 to-surface-raised"
    >
      <SectionHeader id="recommended" title="Recommended next" />
      {isPending && (
        <div role="status" aria-label="Loading recommendation" className="space-y-2">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-full" />
        </div>
      )}
      {error && (
        <ErrorState
          error={error}
          onRetry={() => void refetch()}
          title="Could not load the recommendation"
        />
      )}

      {data && !reco && (
        <EmptyState
          icon={<CircleCheck className="size-5" aria-hidden />}
          title="Nothing left to suggest"
          description="This learner has finished everything they are eligible for."
        />
      )}

      {reco && (
        <div className="animate-rise flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-lg font-semibold">
              <Sparkles className="size-5 shrink-0 text-brand" aria-hidden />
              {reco.courseTitle}
            </p>
            <p className="mt-1.5 text-sm text-ink-soft">{reco.reason}</p>
            {reco.kind === 'unlock' && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-brand-ink">
                <ArrowRight className="size-3.5" aria-hidden />
                Unlocks {reco.target.title}
              </p>
            )}
          </div>

          {reco.enrolled ? (
            <span className="shrink-0 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-ink-soft ring-1 ring-line">
              Already enrolled · {pluralize(reco.remainingLessons, 'lesson')} left
            </span>
          ) : (
            <Button
              variant="primary"
              className="shrink-0"
              loading={enroll.isPending && enroll.variables === reco.courseId}
              onClick={() => onEnroll(reco.courseId, reco.courseTitle)}
            >
              Enroll in this course
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
