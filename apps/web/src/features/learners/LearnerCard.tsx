import type { LearnerSummary } from '@upskill/contracts';
import { NavLink, useSearchParams } from 'react-router-dom';
import { Avatar } from '@/components/ui/Avatar';
import { StatusBadge } from '@/components/ui/Badge';
import { Chip } from '@/components/ui/Chip';
import { Sparkline } from '@/components/ui/Sparkline';
import { cn } from '@/lib/cn';

const MAX_EARNED_SHOWN = 3;

/** One row of the student picker: who they are, what they want, what they have, how active they were. */
export function LearnerCard({ learner }: { learner: LearnerSummary }) {
  const [searchParams] = useSearchParams();
  const statusFilter = searchParams.get('status');
  const to = statusFilter
    ? `/learners/${learner.id}?status=${encodeURIComponent(statusFilter)}`
    : `/learners/${learner.id}`;
  const earnedShown = learner.earnedSkills.slice(0, MAX_EARNED_SHOWN);
  const hiddenCount = learner.earnedSkills.length - earnedShown.length;

  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'block rounded-card border bg-surface-raised p-4 shadow-card transition-all hover:-translate-y-px hover:shadow-lift',
          isActive ? 'border-brand ring-2 ring-brand/20' : 'border-line',
        )
      }
    >
      <div className="flex items-start gap-3">
        <Avatar name={learner.name} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <p className="truncate font-semibold text-ink">{learner.name}</p>
            <StatusBadge status={learner.status} />
          </div>

          <ul aria-label="Goals" className="mt-2 flex flex-wrap gap-1.5">
            {learner.goals.map((g) => (
              <li key={g.slug}>
                <Chip kind="goal">{g.name}</Chip>
              </li>
            ))}
          </ul>

          <ul aria-label="Earned skills" className="mt-1.5 flex flex-wrap gap-1.5">
            {earnedShown.length === 0 ? (
              <li className="text-xs text-ink-muted">No skills earned yet</li>
            ) : (
              earnedShown.map((s) => (
                <li key={s.slug}>
                  <Chip kind="earned">{s.name}</Chip>
                </li>
              ))
            )}
            {hiddenCount > 0 && (
              <li className="self-center text-xs text-ink-muted">+{hiddenCount} more</li>
            )}
          </ul>

          <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
            <p className="tabular text-sm text-ink-soft">
              <span className="font-semibold text-ink">{learner.activeDaysLast7}</span> of 7 days
              active
            </p>
            <Sparkline buckets={learner.activity} />
          </div>
        </div>
      </div>
    </NavLink>
  );
}
