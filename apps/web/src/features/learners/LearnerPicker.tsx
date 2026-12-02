import { Users } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import type { LearnerStatus } from '@upskill/contracts';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Skeleton } from '@/components/ui/Skeleton';
import { LearnerCard } from './LearnerCard';
import { useLearners } from './api';

const STATUS_LABELS: Record<LearnerStatus, string> = {
  'at-risk': 'At risk',
  'on-track': 'On track',
  idle: 'Not started',
};

export function LearnerPicker() {
  const { data, isPending, error, refetch } = useLearners();
  const [searchParams] = useSearchParams();
  const requestedStatus = searchParams.get('status');
  const status =
    requestedStatus && requestedStatus in STATUS_LABELS
      ? (requestedStatus as LearnerStatus)
      : undefined;
  const learners = data?.filter((learner) => !status || learner.status === status);

  return (
    <div>
      <h1 className="mb-3 text-lg font-semibold">Learners</h1>
      {status && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-surface-sunken px-3 py-2 text-sm">
          <span>
            Showing: <strong>{STATUS_LABELS[status]}</strong>
          </span>
          <Link to="/learners" className="font-medium text-brand hover:underline">
            Clear filter
          </Link>
        </div>
      )}

      {isPending && (
        <div role="status" aria-label="Loading learners" className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-36 rounded-card" />
          ))}
        </div>
      )}

      {error && (
        <ErrorState
          error={error}
          onRetry={() => void refetch()}
          title="Could not load your learners"
        />
      )}

      {data && data.length === 0 && !status && (
        <EmptyState
          icon={<Users className="size-5" aria-hidden />}
          title="No learners in this center yet"
          description="When a learner joins your center, they will appear here."
        />
      )}

      {learners && learners.length === 0 && status && (
        <EmptyState
          icon={<Users className="size-5" aria-hidden />}
          title={`No learners match “${STATUS_LABELS[status!]}”`}
          description="There are no learners in this status right now."
        />
      )}

      {learners && learners.length > 0 && (
        <ul className="space-y-3">
          {learners.map((learner) => (
            <li key={learner.id}>
              <LearnerCard learner={learner} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
