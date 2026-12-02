import { initials } from '@/lib/format';
import { cn } from '@/lib/cn';

export function Avatar({ name, size = 'md' }: { name: string; size?: 'md' | 'lg' }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-semibold text-brand-ink',
        size === 'lg' ? 'size-14 text-lg' : 'size-10 text-sm',
      )}
    >
      {initials(name)}
    </span>
  );
}
