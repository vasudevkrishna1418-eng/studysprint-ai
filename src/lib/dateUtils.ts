import { format, parse, isValid, subDays, differenceInCalendarDays } from 'date-fns';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Formats a Date object as YYYY-MM-DD in the user's LOCAL timezone.
 * Avoids Date.toISOString() UTC-shift bugs.
 */
export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayLocalDate(): string {
  return toLocalDateString(new Date());
}

/**
 * Parses a strict YYYY-MM-DD string into a local Date at noon (12:00:00)
 * to avoid DST midnight boundary shifts. Returns null if invalid or impossible
 * (e.g., 2026-02-30 or 2026-13-01).
 */
export function parseLocalDate(dateStr: string): Date | null {
  if (typeof dateStr !== 'string' || !DATE_PATTERN.test(dateStr.trim())) {
    return null;
  }
  const trimmed = dateStr.trim();
  const parsed = parse(trimmed, 'yyyy-MM-dd', new Date(2000, 0, 1, 12, 0, 0));
  if (!isValid(parsed)) {
    return null;
  }
  // Verify round-trip matches input to reject impossible dates like 2026-02-30
  if (toLocalDateString(parsed) !== trimmed) {
    return null;
  }
  parsed.setHours(12, 0, 0, 0);
  return parsed;
}

export function isValidCalendarDate(dateStr: string): boolean {
  return parseLocalDate(dateStr) !== null;
}

/**
 * Returns the signed number of calendar days from `fromDateStr` to `toDateStr`.
 * Positive when `toDateStr` is after `fromDateStr`.
 */
export function calendarDaysBetween(fromDateStr: string, toDateStr: string): number {
  const from = parseLocalDate(fromDateStr);
  const to = parseLocalDate(toDateStr);
  if (!from || !to) return 0;
  return differenceInCalendarDays(to, from);
}

export function shiftLocalDate(dateStr: string, deltaDays: number): string {
  const base = parseLocalDate(dateStr);
  if (!base) return getTodayLocalDate();
  const shifted = subDays(base, -deltaDays);
  return toLocalDateString(shifted);
}

/**
 * Checks whether `dateStr` falls inside the rolling 7-day window ending on `referenceDate`:
 * today + the 6 preceding calendar days (inclusive).
 */
export function isWithinLastSevenDays(
  dateStr: string,
  referenceDate: string = getTodayLocalDate()
): boolean {
  const from = parseLocalDate(dateStr);
  const ref = parseLocalDate(referenceDate);
  if (!from || !ref) return false;
  const diff = differenceInCalendarDays(ref, from);
  return diff >= 0 && diff <= 6;
}

/**
 * Returns an ordered array of the 7 local date strings ending at `referenceDate`.
 */
export function getRollingSevenDayDates(
  referenceDate: string = getTodayLocalDate()
): string[] {
  const ref = parseLocalDate(referenceDate) ?? new Date();
  const dates: string[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    dates.push(toLocalDateString(subDays(ref, i)));
  }
  return dates;
}

export function formatDisplayDate(dateStr: string): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return format(parsed, 'MMM d, yyyy');
}

export function formatShortDay(dateStr: string): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return format(parsed, 'EEE');
}

export function formatMonthDay(dateStr: string): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return format(parsed, 'MMM d');
}

export function formatMinutesAsHoursMinutes(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function formatHoursDecimal(totalMinutes: number): string {
  const hours = Math.max(0, totalMinutes) / 60;
  return hours.toFixed(1).replace(/\.0$/, '');
}
