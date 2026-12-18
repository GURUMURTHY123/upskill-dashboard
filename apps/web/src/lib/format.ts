export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');

export const pluralize = (count: number, one: string, many = `${one}s`): string =>
  `${count} ${count === 1 ? one : many}`;

/** "Active today", "1 day inactive", "7 days inactive". */
export function inactivityLabel(daysInactive: number): string {
  if (daysInactive <= 0) return 'Active in the last day';
  return `${pluralize(daysInactive, 'day')} inactive`;
}

/** Absolute, not "2 hours ago": the server may be running a pinned clock for a demo. */
export const formatDateTime = (iso: string): string =>
  new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));

/** `10 Dec 2026`. A calendar date, for things like "moved here on". */
export const formatDate = (iso: string): string =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(iso),
  );

/** `2026-10-04` -> `Sun`. Parsed at midday UTC so no timezone can push it to another day. */
export const weekdayShort = (dateKey: string): string =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(
    new Date(`${dateKey}T12:00:00Z`),
  );

export const greeting = (hour: number): string =>
  hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
