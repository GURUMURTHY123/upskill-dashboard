import { Users } from 'lucide-react';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { Skeleton } from '@/components/ui/Skeleton';
import { LearnerCard } from './LearnerCard';
import { useLearners } from './api';

export function LearnerPicker() {
  const { data, isPending, error, refetch } = useLearners();

  return (
    <div>
      <h1 className="mb-3 text-lg font-semibold">Learners</h1>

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

      {data && data.length === 0 && (
        <EmptyState
          icon={<Users className="size-5" aria-hidden />}
          title="No learners in this center yet"
          description="When a learner joins your center, they will appear here."
        />
      )}

      {data && data.length > 0 && (
        <ul className="space-y-3">
          {data.map((learner) => (
            <li key={learner.id}>
              <LearnerCard learner={learner} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
