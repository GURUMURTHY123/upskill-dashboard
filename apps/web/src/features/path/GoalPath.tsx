import type { GoalPath as GoalPathData, PathNode } from '@upskill/contracts';
import { Check, Lock } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, SectionHeader } from '@/components/ui/Card';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { cn } from '@/lib/cn';
import { useGoalPaths } from './api';

const STATE_LABEL: Record<PathNode['state'], string> = {
  completed: 'Completed',
  'in-progress': 'In progress',
  ready: 'Ready to start',
  locked: 'Locked',
};

function StepDot({ state }: { state: PathNode['state'] }) {
  const base =
    'relative z-10 inline-flex size-7 shrink-0 items-center justify-center rounded-full border-2';
  if (state === 'completed')
    return (
      <span className={cn(base, 'border-brand bg-brand text-ink-on-brand')}>
        <Check className="size-4" aria-hidden />
      </span>
    );
  if (state === 'locked')
    return (
      <span className={cn(base, 'border-line-strong bg-surface-sunken text-ink-muted')}>
        <Lock className="size-3.5" aria-hidden />
      </span>
    );
  return (
    <span
      className={cn(
        base,
        'bg-surface',
        state === 'in-progress' ? 'border-brand' : 'border-line-strong',
      )}
    >
      {state === 'in-progress' && <span className="size-2.5 rounded-full bg-brand" />}
    </span>
  );
}

function GoalRoute({ path }: { path: GoalPathData }) {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="font-semibold">{path.skillName}</h3>
        {path.earned ? (
          <Badge tone="success" icon={<Check className="size-3.5" aria-hidden />}>
            Earned
          </Badge>
        ) : (
          <Badge tone="neutral">In progress</Badge>
        )}
      </div>

      {path.nodes.length === 0 ? (
        <p className="text-sm text-ink-muted">No course teaches this skill yet.</p>
      ) : (
        <ol aria-label={`Route to ${path.skillName}`}>
          {path.nodes.map((node, i) => (
            <li key={node.courseId} className="relative flex gap-3 pb-4 last:pb-0">
              {/* the line joining this step to the next */}
              {i < path.nodes.length - 1 && (
                <span
                  aria-hidden
                  className="absolute left-3.5 top-7 h-full w-0.5 -translate-x-1/2 bg-line-strong"
                />
              )}
              <StepDot state={node.state} />
              <div className="min-w-0 pt-0.5">
                <p
                  className={cn(
                    'text-sm font-medium',
                    node.state === 'locked' ? 'text-ink-muted' : 'text-ink',
                  )}
                >
                  {node.title}
                  {node.teachesGoal && (
                    <span className="ml-1.5 text-xs font-normal text-brand-ink">
                      teaches {path.skillName}
                    </span>
                  )}
                </p>
                <p className="tabular text-xs text-ink-muted">
                  {STATE_LABEL[node.state]}
                  {node.state !== 'ready' && node.state !== 'completed' && node.percent > 0
                    ? ` · ${node.percent}%`
                    : ''}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function GoalPath({ studentId }: { studentId: string }) {
  const { data, isPending, error, refetch } = useGoalPaths(studentId);
  return (
    <Card aria-labelledby="path">
      <SectionHeader
        id="path"
        title="Path to goal"
        description="The courses between here and each goal."
      />
      {isPending && <SkeletonCard lines={4} />}
      {error && (
        <ErrorState error={error} onRetry={() => void refetch()} title="Could not load the path" />
      )}
      {data && data.length === 0 && (
        <EmptyState title="No goals set" description="Goals decide what we recommend." />
      )}
      {data && data.length > 0 && (
        <div className="space-y-6">
          {data.map((p) => (
            <GoalRoute key={p.skill} path={p} />
          ))}
        </div>
      )}
    </Card>
  );
}
