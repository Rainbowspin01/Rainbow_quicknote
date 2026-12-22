import { describe, expect, it } from 'vitest';
import {
  formatDateYYYYMMDD,
  formatFullDateTime,
  formatRelativeTime,
  formatTimeHHmm,
} from '../src/utils/time';

describe('time utils', () => {
  const now = new Date(2026, 11, 22, 16, 30, 0).getTime();

  it('formats timestamps within one minute as 刚刚', () => {
    expect(formatRelativeTime(now - 10_000, now)).toBe('刚刚');
    expect(formatRelativeTime(now + 5_000, now)).toBe('刚刚');
  });

  it('formats timestamps within one hour as X分钟前', () => {
    expect(formatRelativeTime(now - 5 * 60_000, now)).toBe('5分钟前');
    expect(formatRelativeTime(now - 59 * 60_000, now)).toBe('59分钟前');
  });

  it('formats earlier today, yesterday, and older dates accurately', () => {
    const earlierToday = new Date(2026, 11, 22, 9, 5, 0).getTime();
    const yesterday = new Date(2026, 11, 21, 21, 18, 0).getTime();
    const lastWeek = new Date(2026, 11, 15, 8, 0, 0).getTime();

    expect(formatRelativeTime(earlierToday, now)).toBe('今天 09:05');
    expect(formatRelativeTime(yesterday, now)).toBe('昨天 21:18');
    expect(formatRelativeTime(lastWeek, now)).toBe('2026-12-15');
  });

  it('formats exact clock and full datetime strings with zero padding', () => {
    const sample = new Date(2026, 0, 5, 7, 4, 0).getTime();
    expect(formatTimeHHmm(sample)).toBe('07:04');
    expect(formatDateYYYYMMDD(sample)).toBe('2026-01-05');
    expect(formatFullDateTime(sample)).toBe('2026-01-05 07:04');
  });
});
