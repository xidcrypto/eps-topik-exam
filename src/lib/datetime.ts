/** Calendar helpers using a named IANA timezone (e.g. Asia/Jakarta). Store UTC; display local. */

const dateKeyFormatterCache = new Map<string, Intl.DateTimeFormat>();

function dateKeyFormatter(timeZone: string) {
  let fmt = dateKeyFormatterCache.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    dateKeyFormatterCache.set(timeZone, fmt);
  }
  return fmt;
}

/** YYYY-MM-DD in the given timezone. */
export function dateKeyInTimeZone(date: Date, timeZone: string): string {
  return dateKeyFormatter(timeZone).format(date);
}

/**
 * Inclusive local calendar day [start, end) as UTC Date bounds.
 * Uses binary-search style stepping so DST/offset changes stay correct.
 */
export function dayBoundsUtc(dateKey: string, timeZone: string): { start: Date; end: Date } {
  const start = localMidnightUtc(dateKey, timeZone);
  const nextKey = addCalendarDays(dateKey, 1);
  const end = localMidnightUtc(nextKey, timeZone);
  return { start, end };
}

export function addCalendarDays(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const utc = new Date(Date.UTC(y!, m! - 1, d! + days));
  return utc.toISOString().slice(0, 10);
}

/** Find the UTC instant that is local midnight for dateKey in timeZone. */
export function localMidnightUtc(dateKey: string, timeZone: string): Date {
  // Guess: treat dateKey as UTC midnight then adjust by observed offset.
  let guess = new Date(`${dateKey}T00:00:00.000Z`);
  for (let i = 0; i < 4; i += 1) {
    const observed = dateKeyInTimeZone(guess, timeZone);
    if (observed === dateKey && isLocalMidnight(guess, timeZone)) return guess;
    const deltaDays = calendarDiffDays(observed, dateKey);
    guess = new Date(guess.getTime() + deltaDays * 86_400_000);
    // Fine-tune to midnight
    const parts = getTimeZoneParts(guess, timeZone);
    const msIntoDay =
      ((parts.hour * 60 + parts.minute) * 60 + parts.second) * 1000 + parts.millisecond;
    guess = new Date(guess.getTime() - msIntoDay);
  }
  return guess;
}

function isLocalMidnight(date: Date, timeZone: string) {
  const parts = getTimeZoneParts(date, timeZone);
  return parts.hour === 0 && parts.minute === 0 && parts.second === 0 && parts.millisecond === 0;
}

function calendarDiffDays(fromKey: string, toKey: string) {
  const a = Date.parse(`${fromKey}T00:00:00Z`);
  const b = Date.parse(`${toKey}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

function getTimeZoneParts(date: Date, timeZone: string) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
  });
  const map: Record<string, string> = {};
  for (const part of fmt.formatToParts(date)) {
    if (part.type !== "literal") map[part.type] = part.value;
  }
  return {
    hour: Number(map.hour ?? 0),
    minute: Number(map.minute ?? 0),
    second: Number(map.second ?? 0),
    millisecond: Number(map.fractionalSecond ?? 0),
  };
}

export function formatInTimeZone(
  date: Date | string | null | undefined,
  timeZone: string,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeStyle: "short",
  },
): string {
  if (!date) return "—";
  const value = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", { timeZone, ...options }).format(value);
}

/** Inclusive range of YYYY-MM-DD keys from start through end. */
export function eachDateKey(startKey: string, endKey: string): string[] {
  const keys: string[] = [];
  let cursor = startKey;
  let guard = 0;
  while (cursor <= endKey && guard < 400) {
    keys.push(cursor);
    cursor = addCalendarDays(cursor, 1);
    guard += 1;
  }
  return keys;
}

export function parseDateKey(value: string | null | undefined): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const check = new Date(Date.UTC(y!, m! - 1, d!));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m! - 1 || check.getUTCDate() !== d) {
    return null;
  }
  return value;
}
