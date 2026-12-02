import type { ActivityBucket } from '@upskill/contracts';
import { weekdayShort } from '@/lib/format';
import { cn } from '@/lib/cn';

/**
 * Seven bars, one per day, oldest first: lessons completed that day.
 * Inline SVG, no chart library. Zero days still draw a faint stub so the week reads as a week.
 */
export function Sparkline({
  buckets,
  className,
}: {
  buckets: ActivityBucket[];
  className?: string;
}) {
  const max = Math.max(1, ...buckets.map((b) => b.count));
  const width = 7 * 8 - 3;
  const height = 24;

  const description = buckets.map((b) => `${weekdayShort(b.date)} ${b.count}`).join(', ');
  return (
    <svg
      role="img"
      aria-label={`Lessons completed per day over the last 7 days: ${description}`}
      viewBox={`0 0 ${width} ${height}`}
      className={cn('h-6 w-14 shrink-0', className)}
    >
      {buckets.map((b, i) => {
        const barHeight = b.count === 0 ? 3 : Math.max(5, (b.count / max) * (height - 2));
        return (
          <rect
            key={b.date}
            x={i * 8}
            y={height - barHeight}
            width={5}
            height={barHeight}
            rx={1.5}
            className={b.count === 0 ? 'fill-line-strong' : 'fill-brand'}
          >
            <title>{`${weekdayShort(b.date)}: ${b.count} ${b.count === 1 ? 'lesson' : 'lessons'}`}</title>
          </rect>
        );
      })}
    </svg>
  );
}
