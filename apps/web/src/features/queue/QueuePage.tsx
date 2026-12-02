import type { RiskQueue, RiskQueueItem } from '@upskill/contracts';
import {
  ArrowRight,
  CircleCheck,
  MessageSquarePlus,
  TrendingUp,
  TriangleAlert,
  CircleDot,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card, SectionHeader } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Sparkline } from '@/components/ui/Sparkline';
import { EmptyState, ErrorState } from '@/components/ui/States';
import { useAuth } from '@/features/auth/AuthProvider';
import { cn } from '@/lib/cn';
import { formatDateTime, greeting, pluralize } from '@/lib/format';
import { useRiskQueue } from './api';

function Stat({
  label,
  value,
  tone,
  icon,
  status,
}: {
  label: string;
  value: number;
  tone: 'warning' | 'success' | 'neutral';
  icon: ReactNode;
  status: 'at-risk' | 'on-track' | 'idle';
}) {
  const tones = {
    warning: 'bg-warning-soft text-warning-ink',
    success: 'bg-success-soft text-success-ink',
    neutral: 'bg-surface-sunken text-ink-soft',
  };
  return (
    <Link
      to={`/learners?status=${status}`}
      aria-label={`${label}: ${value} learners. View learners.`}
      className="flex items-center gap-3 rounded-card border border-line bg-surface-raised p-4 shadow-card transition hover:-translate-y-px hover:border-brand hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <span
        className={cn(
          'inline-flex size-10 shrink-0 items-center justify-center rounded-xl',
          tones[tone],
        )}
      >
        {icon}
      </span>
      <div>
        <p className="tabular text-2xl font-semibold leading-none">{value}</p>
        <p className="mt-1 text-sm text-ink-muted">{label}</p>
      </div>
    </Link>
  );
}

function Stats({ counts }: { counts: RiskQueue['counts'] }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <Stat
        label="At risk"
        value={counts.atRisk}
        tone="warning"
        icon={<TriangleAlert className="size-5" aria-hidden />}
        status="at-risk"
      />
      <Stat
        label="On track"
        value={counts.onTrack}
        tone="success"
        icon={<TrendingUp className="size-5" aria-hidden />}
        status="on-track"
      />
      <Stat
        label="Not started"
        value={counts.idle}
        tone="neutral"
        icon={<CircleDot className="size-5" aria-hidden />}
        status="idle"
      />
    </div>
  );
}

function QueueRow({ item }: { item: RiskQueueItem }) {
  const { learner } = item;
  return (
    <li className="animate-rise rounded-xl border border-line bg-surface p-4">
      <div className="flex items-start gap-3">
        <Avatar name={learner.name} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">{learner.name}</p>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning-ink">
              <TriangleAlert className="size-3.5" aria-hidden />
              {pluralize(item.daysInactive, 'day')} quiet
            </span>
          </div>

          <p className="mt-1 text-sm text-ink-soft">{item.reason}</p>

          {item.lastCheckIn && (
            <p className="mt-2 rounded-lg bg-surface-sunken px-3 py-2 text-xs text-ink-soft">
              <span className="font-semibold">Last {item.lastCheckIn.kind}</span> by{' '}
              {item.lastCheckIn.coachName}, {formatDateTime(item.lastCheckIn.createdAt)}:{' '}
              {item.lastCheckIn.note}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs text-ink-muted">
              <Sparkline buckets={learner.activity} />
              <span className="tabular">{learner.activeDaysLast7}/7 days active</span>
            </div>
            <div className="flex gap-2">
              <Link to={`/learners/${learner.id}?focus=check-in`}>
                <Button
                  size="sm"
                  variant="primary"
                  icon={<MessageSquarePlus className="size-4" aria-hidden />}
                  tabIndex={-1}
                >
                  Check in
                </Button>
              </Link>
              <Link to={`/learners/${learner.id}`}>
                <Button
                  size="sm"
                  icon={<ArrowRight className="size-4" aria-hidden />}
                  tabIndex={-1}
                >
                  Open
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

export function QueuePage() {
  const { coach } = useAuth();
  const { data, isPending, error, refetch } = useRiskQueue();
  const firstName = coach?.name.split(' ')[0] ?? '';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {greeting(new Date().getHours())}, {firstName}
        </h1>
        <p className="mt-1 text-ink-muted">
          Here is who needs you in the {coach?.center.name} center.
        </p>
      </div>

      {isPending && (
        <div role="status" aria-label="Loading dashboard" className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20 rounded-card" />
            ))}
          </div>
          <Skeleton className="h-40 rounded-card" />
        </div>
      )}
      {error && (
        <ErrorState
          error={error}
          onRetry={() => void refetch()}
          title="Could not load the dashboard"
        />
      )}

      {data && (
        <>
          <Stats counts={data.counts} />
          <Card aria-labelledby="needs-attention">
            <SectionHeader
              id="needs-attention"
              title="Needs attention"
              description="Inactive for more than 3 days, most overdue first."
            />
            {data.atRisk.length === 0 ? (
              <EmptyState
                icon={<CircleCheck className="size-5 text-success-ink" aria-hidden />}
                title={
                  data.counts.onTrack + data.counts.idle === 0
                    ? 'No learners in this center yet'
                    : 'Everyone is on track'
                }
                description={
                  data.counts.onTrack + data.counts.idle === 0
                    ? 'When learners join your center they will appear here.'
                    : 'Nobody has been quiet for more than 3 days.'
                }
              />
            ) : (
              <ul className="space-y-3">
                {data.atRisk.map((item) => (
                  <QueueRow key={item.learner.id} item={item} />
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
