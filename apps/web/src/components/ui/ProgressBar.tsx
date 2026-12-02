import { cn } from '@/lib/cn';

type Tone = 'brand' | 'success' | 'warning';
const fill: Record<Tone, string> = {
  brand: 'bg-brand',
  success: 'bg-success-solid',
  warning: 'bg-warning-solid',
};

export function ProgressBar({
  value,
  tone = 'brand',
  label,
  className,
}: {
  value: number;
  tone?: Tone;
  label: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-surface-sunken', className)}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-500', fill[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
