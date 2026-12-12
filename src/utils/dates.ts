// Date helpers. All app dates are local-time 'YYYY-MM-DD' strings.
import type { TFunction } from 'i18next';

const MONTH_KEYS = [
  'jan', 'feb', 'mar', 'apr', 'may', 'jun',
  'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
] as const;

const pad = (n: number): string => String(n).padStart(2, '0');

/** Local calendar date as 'YYYY-MM-DD' (never UTC, so a late-night entry stays on today). */
export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

/** Parse 'YYYY-MM-DD' to a Date at local midnight. */
export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function addDays(iso: string, days: number): string {
  const date = parseISODate(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

/** month is 1-12. Returns the first day of the resulting month. */
export function addMonths(year: number, month: number, delta: number): { year: number; month: number } {
  const total = year * 12 + (month - 1) + delta;
  return { year: Math.floor(total / 12), month: (total % 12) + 1 };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** Shorter label for tight spaces: "Dec 26". */
export function shortMonthLabel(t: TFunction, year: number, month: number): string {
  const key = MONTH_KEYS[month - 1];
  return `${key ? t(`months.${key}`) : month} ${String(year).slice(-2)}`;
}

/** Long label: "December 2026" / "ડિસેમ્બર 2026". */
export function monthLabel(t: TFunction, year: number, month: number): string {
  const key = MONTH_KEYS[month - 1];
  return `${key ? t(`months.${key}`) : month} ${year}`;
}

/** Human date: uses the device locale, falls back to 12/12/2026. */
export function formatDate(iso: string, locale = 'en-IN'): string {
  try {
    return parseISODate(iso).toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

/** Day of month number from 'YYYY-MM-DD'. */
export function dayOfMonth(iso: string): number {
  return Number(iso.slice(8, 10));
}

/** Locale tag for toLocaleDateString; unsupported tags fall back safely. */
export function localeFor(language: string): string {
  return language === 'en' ? 'en-IN' : `${language}-IN`;
}

/** Short weekday name for a column header, e.g. 'Mon'. Falls back to English. */
export function weekdayShort(iso: string, locale = 'en-IN'): string {
  try {
    return parseISODate(iso).toLocaleDateString(locale, { weekday: 'short' });
  } catch {
    return parseISODate(iso).toLocaleDateString('en-IN', { weekday: 'short' });
  }
}

/** 0 = Sunday ... 6 = Saturday. */
export function weekdayIndex(iso: string): number {
  return parseISODate(iso).getDay();
}
