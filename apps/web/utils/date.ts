/**
 * Formats a Date as YYYY-MM-DD in the user's local timezone (avoids UTC day-shift
 * from toISOString().slice(0, 10) between 00:00 and 05:29 IST).
 */
export function formatLocalDateYMD(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

