import { describe, it, expect } from '@jest/globals';
import {
  todayISO,
  addDays,
  addMonths,
  daysInMonth,
  parseISODate,
  toISODate,
  monthLabel,
  weekdayIndex,
  localeFor,
} from './dates';
import type { TFunction } from 'i18next';

const t = ((key: string) => key) as unknown as TFunction;

describe('date helpers', () => {
  it('formats local dates as YYYY-MM-DD', () => {
    expect(toISODate(new Date(2026, 11, 12))).toBe('2026-12-12');
    expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('round-trips a date through parse and format', () => {
    expect(toISODate(parseISODate('2024-02-29'))).toBe('2024-02-29');
  });

  it('moves across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addMonths(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(addMonths(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
  });

  it('knows month lengths', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);
  });

  it('labels months through i18n keys', () => {
    expect(monthLabel(t, 2026, 1)).toBe('months.jan 2026');
    expect(todayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('knows weekdays and locale tags', () => {
    expect(weekdayIndex('2026-12-12')).toBe(6); // Saturday
    expect(weekdayIndex('2026-12-13')).toBe(0); // Sunday
    expect(localeFor('gu')).toBe('gu-IN');
    expect(localeFor('en')).toBe('en-IN');
    expect(localeFor('hi')).toBe('hi-IN');
  });
});
