import type { ConfigService } from '@nestjs/config';
import { ClockService } from './clock.service';

const clockWith = (now?: string) => new ClockService({ get: () => now } as unknown as ConfigService<never, true>);

describe('ClockService', () => {
  it('returns the pinned instant when APP_NOW is set', () => {
    expect(clockWith('2026-10-06T10:00:00+05:30').now().toISOString()).toBe('2026-10-06T04:30:00.000Z');
  });
  it('returns the real time otherwise', () => {
    const before = Date.now();
    const t = clockWith(undefined).now().getTime();
    expect(t).toBeGreaterThanOrEqual(before);
    expect(t).toBeLessThanOrEqual(Date.now());
  });
});
