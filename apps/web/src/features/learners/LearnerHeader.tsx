import type { LearnerSummary } from '@upskill/contracts';
import { ArrowRightLeft, History } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Sparkline } from '@/components/ui/Sparkline';
import { formatDate } from '@/lib/format';
import { MoveLearnerDialog } from './MoveLearnerDialog';

export function LearnerHeader({ learner }: { learner: LearnerSummary }) {
  const [moving, setMoving] = useState(false);
  return (
    <Card className="animate-rise">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <Avatar name={learner.name} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold tracking-tight">{learner.name}</h2>
              <StatusBadge status={learner.status} />
            </div>
            {learner.movedFrom && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                <History className="size-3.5" aria-hidden />
                Moved here from {learner.movedFrom.centerName} on{' '}
                {formatDate(learner.movedFrom.movedAt)}. Their progress came with them.
              </p>
            )}
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                <dt className="shrink-0 text-ink-muted sm:w-16">Goals</dt>
                <dd>
                  <ul className="flex flex-wrap gap-1.5">
                    {learner.goals.map((g) => (
                      <li key={g.slug}>
                        <Chip kind="goal">{g.name}</Chip>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                <dt className="shrink-0 text-ink-muted sm:w-16">Earned</dt>
                <dd>
                  {learner.earnedSkills.length === 0 ? (
                    <span className="text-ink-muted">
                      Nothing yet. A skill is earned at 80% of its course.
                    </span>
                  ) : (
                    <ul className="flex flex-wrap gap-1.5">
                      {learner.earnedSkills.map((s) => (
                        <li key={s.slug}>
                          <Chip kind="earned">{s.name}</Chip>
                        </li>
                      ))}
                    </ul>
                  )}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl bg-surface-sunken px-4 py-3 sm:flex-col sm:items-end sm:gap-2">
          <div className="text-right">
            <p className="tabular text-2xl font-semibold leading-none">
              {learner.activeDaysLast7}
              <span className="text-base font-medium text-ink-muted"> / 7</span>
            </p>
            <p className="mt-1 text-xs text-ink-muted">days active this week</p>
          </div>
          <Sparkline buckets={learner.activity} className="h-8 w-20" />
        </div>
      </div>
      <div className="mt-4 flex justify-end border-t border-line pt-3">
        <Button
          size="sm"
          variant="ghost"
          icon={<ArrowRightLeft className="size-4" aria-hidden />}
          onClick={() => setMoving(true)}
        >
          Move to another center
        </Button>
      </div>
      {moving && (
        <MoveLearnerDialog
          studentId={learner.id}
          name={learner.name}
          onClose={() => setMoving(false)}
        />
      )}
    </Card>
  );
}
