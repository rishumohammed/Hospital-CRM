import { startOfDay, endOfDay } from 'date-fns';
import { toZonedTime, fromZonedTime } from 'date-fns-tz';

export const APP_TIMEZONE = 'Asia/Kolkata';

/**
 * Parses a YYYY-MM-DD string or ISO timestamp into the start or end of that
 * calendar day in the clinic's timezone (Asia/Kolkata by default).
 */
export function parseBoundaryInTz(raw: string, isEnd: boolean, timezone: string = APP_TIMEZONE): Date {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return fromZonedTime(`${trimmed} ${isEnd ? '23:59:59.999' : '00:00:00.000'}`, timezone);
  }
  const zoned = toZonedTime(new Date(trimmed), timezone);
  return fromZonedTime(isEnd ? endOfDay(zoned) : startOfDay(zoned), timezone);
}

/**
 * Returns [startOfDay, endOfDay] in the clinic's timezone for a Date or date string.
 */
export function dayRangeInTz(dateInput: Date | string, timezone: string = APP_TIMEZONE): { start: Date; end: Date } {
  if (typeof dateInput === 'string') {
    return {
      start: parseBoundaryInTz(dateInput, false, timezone),
      end: parseBoundaryInTz(dateInput, true, timezone),
    };
  }
  const zoned = toZonedTime(dateInput, timezone);
  return {
    start: fromZonedTime(startOfDay(zoned), timezone),
    end: fromZonedTime(endOfDay(zoned), timezone),
  };
}

