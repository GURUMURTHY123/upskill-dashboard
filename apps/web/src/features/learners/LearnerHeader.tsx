import type { LearnerSummary } from '@upskill/contracts';
import { Avatar } from '@/components/ui/Avatar';
import { StatusBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Sparkline } from '@/components/ui/Sparkline';

export function LearnerHeader({ learner }: { learner: LearnerSummary }) {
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
    </Card>
  );
}
