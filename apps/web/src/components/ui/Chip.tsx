import { Check, Flag } from 'lucide-react';
import { cn } from '@/lib/cn';

/** A skill. `goal` is something the learner wants; `earned` is something they have. */
export function Chip({ children, kind }: { children: string; kind: 'goal' | 'earned' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium',
        kind === 'goal' ? 'bg-brand-soft text-brand-ink' : 'bg-success-soft text-success-ink',
      )}
    >
      {kind === 'goal' ? (
        <Flag className="size-3" aria-hidden />
      ) : (
        <Check className="size-3" aria-hidden />
      )}
      <span className="sr-only">{kind === 'goal' ? 'Goal: ' : 'Earned: '}</span>
      {children}
    </span>
  );
}
