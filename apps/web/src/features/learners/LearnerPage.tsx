import { ChevronLeft, UserX } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/States';
import { ApiError } from '@/lib/api';
import { CheckInLog } from '@/features/checkins/CheckInLog';
import { AvailableCourses } from '@/features/courses/AvailableCourses';
import { MyCourses } from '@/features/courses/MyCourses';
import { GoalPath } from '@/features/path/GoalPath';
import { RecommendationCard } from '@/features/recommendations/RecommendationCard';
import { LearnerHeader } from './LearnerHeader';
import { useLearner } from './api';

/** One learner: who they are, what to do next, how they are doing, and what the coach has done. */
export function LearnerPage() {
  const { studentId = '' } = useParams();
  const [params] = useSearchParams();
  const statusFilter = params.get('status');
  const learnersPath = statusFilter
    ? `/learners?status=${encodeURIComponent(statusFilter)}`
    : '/learners';
  const { data: learner, isPending, error, refetch } = useLearner(studentId);

  const back = (
    <Link
      to={learnersPath}
      className="mb-3 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-ink-muted hover:text-ink lg:hidden"
    >
      <ChevronLeft className="size-4" aria-hidden />
      All learners
    </Link>
  );

  if (isPending) {
    return (
      <div>
        {back}
        <SkeletonCard lines={4} />
      </div>
    );
  }

  if (error) {
    // The API answers 404 for a learner who is not in this coach's center, and says nothing more.
    const missing = error instanceof ApiError && error.status === 404;
    return (
      <div>
        {back}
        <ErrorState
          error={
            missing ? new ApiError('We could not find that learner in your center.', 404) : error
          }
          title={missing ? 'Learner not found' : 'Could not load this learner'}
          onRetry={missing ? undefined : () => void refetch()}
        />
        {missing && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-sm text-ink-muted">
            <UserX className="size-4" aria-hidden />
            They may have moved to another center.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {back}
      <LearnerHeader learner={learner} />
      <RecommendationCard studentId={studentId} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="space-y-5">
          <MyCourses studentId={studentId} />
          <AvailableCourses studentId={studentId} />
        </div>
        <div className="space-y-5">
          <GoalPath studentId={studentId} />
          <CheckInLog studentId={studentId} autoFocus={params.get('focus') === 'check-in'} />
        </div>
      </div>
    </div>
  );
}
