import { Award, CircleDot, Lock, TrendingUp, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'success' | 'warning' | 'danger' | 'brand' | 'neutral';

const tones: Record<Tone, string> = {
  success: 'bg-success-soft text-success-ink',
  warning: 'bg-warning-soft text-warning-ink',
  danger: 'bg-danger-soft text-danger-ink',
  brand: 'bg-brand-soft text-brand-ink',
  neutral: 'bg-surface-sunken text-ink-soft',
};

export function Badge({
  tone = 'neutral',
  icon,
  children,
  className,
}: {
  tone?: Tone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export type Status = 'completed' | 'on-track' | 'at-risk' | 'idle' | 'locked';

const STATUS: Record<Status, { label: string; tone: Tone; Icon: typeof Award }> = {
  completed: { label: 'Completed', tone: 'brand', Icon: Award },
  'on-track': { label: 'On track', tone: 'success', Icon: TrendingUp },
  'at-risk': { label: 'At risk', tone: 'warning', Icon: TriangleAlert },
  idle: { label: 'Not started', tone: 'neutral', Icon: CircleDot },
  locked: { label: 'Locked', tone: 'neutral', Icon: Lock },
};

/**
 * Status is never colour alone: every state pairs a colour with an icon and a word,
 * so it reads correctly for colour-blind users and in greyscale print.
 */
export function StatusBadge({ status }: { status: Status }) {
  const { label, tone, Icon } = STATUS[status];
  return (
    <Badge tone={tone} icon={<Icon className="size-3.5" aria-hidden />}>
      {label}
    </Badge>
  );
}
