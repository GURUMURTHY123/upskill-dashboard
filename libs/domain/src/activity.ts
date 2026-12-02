import { RULES } from './rules';

export interface ActivityBucket {
  /** Local calendar date in the centre's timezone, `YYYY-MM-DD`. */
  date: string;
  /** Lessons completed that day. */
  count: number;
}

/** The calendar date `instant` falls on in `timeZone`. `en-CA` formats as YYYY-MM-DD. */
export function localDateKey(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
}

/**
 * `days` consecutive local dates ending today, oldest first.
 *
 * Done with calendar arithmetic rather than "subtract 24h N times", so a
 * daylight-saving change cannot skip or repeat a day.
 */
export function dayKeysEndingAt(now: Date, timeZone: string, days: number): string[] {
  const [y, m, d] = localDateKey(now, timeZone).split('-').map(Number) as [number, number, number];
  const keys: string[] = [];
  for (let back = days - 1; back >= 0; back--) {
    keys.push(new Date(Date.UTC(y, m - 1, d - back)).toISOString().slice(0, 10));
  }
  return keys;
}

/** Lessons completed per local day over the window. This is also the sparkline. */
export function activityBuckets(
  timestamps: readonly Date[],
  now: Date,
  timeZone: string,
  days: number = RULES.ACTIVITY_WINDOW_DAYS,
): ActivityBucket[] {
  const counts = new Map(dayKeysEndingAt(now, timeZone, days).map((k) => [k, 0]));
  for (const t of timestamps) {
    const key = localDateKey(t, timeZone);
    if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].map(([date, count]) => ({ date, count }));
}

/** Distinct days with at least one lesson, not the number of lessons. */
export const activeDays = (buckets: readonly ActivityBucket[]): number =>
  buckets.filter((b) => b.count > 0).length;
