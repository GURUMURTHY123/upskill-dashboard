import { activeDays, activityBuckets, dayKeysEndingAt, localDateKey } from '../src';
import { d } from './fixtures';

const IST = 'Asia/Kolkata';

describe('localDateKey', () => {
  it('uses the centre timezone, not UTC', () => {
    // 19:00Z on the 5th is 00:30 IST on the 6th.
    expect(localDateKey(d('2026-10-05T19:00:00Z'), IST)).toBe('2026-10-06');
    expect(localDateKey(d('2026-10-05T19:00:00Z'), 'UTC')).toBe('2026-10-05');
  });
});

describe('dayKeysEndingAt', () => {
  it('returns N consecutive calendar days, oldest first, ending today', () => {
    expect(dayKeysEndingAt(d('2026-10-06T08:00:00Z'), IST, 7)).toEqual([
      '2026-09-30',
      '2026-10-01',
      '2026-10-02',
      '2026-10-03',
      '2026-10-04',
      '2026-10-05',
      '2026-10-06',
    ]);
  });
  it('crosses a month boundary correctly', () => {
    expect(dayKeysEndingAt(d('2026-03-02T08:00:00Z'), 'UTC', 3)).toEqual([
      '2026-02-28',
      '2026-03-01',
      '2026-03-02',
    ]);
  });
  it('is not thrown off by a daylight-saving change', () => {
    // US clocks go back on 2026-11-01; calendar arithmetic must still give 7 distinct days.
    const keys = dayKeysEndingAt(d('2026-11-03T12:00:00Z'), 'America/New_York', 7);
    expect(new Set(keys).size).toBe(7);
    expect(keys[6]).toBe('2026-11-03');
  });
});

describe('activityBuckets and activeDays', () => {
  const now = d('2026-10-06T08:00:00Z');
  const stamps = [
    d('2026-10-06T02:00:00Z'),
    d('2026-10-06T03:00:00Z'), // two lessons today
    d('2026-10-04T10:00:00Z'), // one two days ago
    d('2026-09-29T10:00:00Z'), // outside the window
  ];

  it('counts lessons per day inside the window', () => {
    const b = activityBuckets(stamps, now, IST, 7);
    expect(b).toHaveLength(7);
    expect(b[6]).toEqual({ date: '2026-10-06', count: 2 });
    expect(b[4]).toEqual({ date: '2026-10-04', count: 1 });
  });
  it('ignores activity older than the window', () => {
    const total = activityBuckets(stamps, now, IST, 7).reduce((n, x) => n + x.count, 0);
    expect(total).toBe(3);
  });
  it('active days counts distinct days, not lessons', () => {
    expect(activeDays(activityBuckets(stamps, now, IST, 7))).toBe(2);
  });
  it('is zero for no activity', () => {
    expect(activeDays(activityBuckets([], now, IST, 7))).toBe(0);
  });
  it('places a late-evening UTC completion on the next IST day', () => {
    const b = activityBuckets([d('2026-10-05T19:00:00Z')], now, IST, 7);
    expect(b[6]?.count).toBe(1); // 2026-10-06 in IST
    expect(b[5]?.count).toBe(0);
  });
});
