import { fromDateKey, toDateKey } from "./pricing";

/**
 * Rental rules, hotel style. The customer picks a check-in day and a check-in
 * hour (10 AM to 6 PM). A one-day rental checks out 4 hours earlier on the next
 * day, but never before 8 AM, so every day is 20 hours of use plus 4 hours for
 * cleaning and service. Longer rentals add 24 hours per extra day.
 */

export const START_TIME_OPTIONS = Array.from({ length: 9 }, (_, index) => {
  const hour = index + 10;
  return `${String(hour).padStart(2, "0")}:00`;
});

export const DEFAULT_START_TIME = "16:00";

/** Hours of cleaning and service between one check-out and the next check-in. */
export const CLEANING_HOURS = 4;

/** Check-out is never earlier than this hour. */
export const EARLIEST_CHECKOUT_TIME = "08:00";

export const SERVICE_GAP_MS = CLEANING_HOURS * 60 * 60 * 1000;

export const MAX_RENTAL_DAYS = 14;

export const BUSINESS_TIME_ZONE = "America/New_York";

const HOUR_MS = 60 * 60 * 1000;

const zoneFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: BUSINESS_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

const bookingDateTimeFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export type BookingSchedule = {
  checkInAt: string;
  checkOutAt: string;
};

export type StayWindow = {
  checkInAt: Date;
  checkOutAt: Date;
};

function zoneClock(instantMs: number) {
  const parts = zoneFormat.formatToParts(new Date(instantMs));
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? "0");
  return {
    dateKey: `${String(value("year")).padStart(4, "0")}-${String(value("month")).padStart(2, "0")}-${String(value("day")).padStart(2, "0")}`,
    asUtcMs: Date.UTC(value("year"), value("month") - 1, value("day"), value("hour"), value("minute"), value("second")),
  };
}

const instantCache = new Map<string, number>();

/** Instant for a New York wall-clock time like "2027-01-10T17:00:00", daylight saving included. */
export function wallInstant(wall: string) {
  const cached = instantCache.get(wall);
  if (cached !== undefined) return new Date(cached);
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(wall);
  if (!match) return new Date(Number.NaN);
  const [, year, month, day, hour, minute, second] = match;
  const asUtc = Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second ?? 0));
  const offset = (guess: number) => zoneClock(guess).asUtcMs - Math.floor(guess / 1000) * 1000;
  let instant = asUtc - offset(asUtc);
  instant = asUtc - offset(instant);
  if (instantCache.size > 4000) instantCache.clear();
  instantCache.set(wall, instant);
  return new Date(instant);
}

export function businessDateKey(now = new Date()) {
  return zoneClock(now.getTime()).dateKey;
}

export function addDays(dateKey: string, days: number) {
  const date = fromDateKey(dateKey);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

function isValidDateKey(dateKey: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateKey) && toDateKey(fromDateKey(dateKey)) === dateKey;
}

/** Whole days between two date keys (end minus start). */
export function daysBetween(startKey: string, endKey: string) {
  const start = fromDateKey(startKey);
  const end = fromDateKey(endKey);
  return Math.round((Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) - Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) / (24 * HOUR_MS));
}

/** The N start dates of an N-day rental: [start, start+1, ...]. */
export function rentalDateKeys(startKey: string, days: number) {
  return Array.from({ length: days }, (_, index) => addDays(startKey, index));
}

/** Check-out day for a set of consecutive rental days: the day after the last one. */
export function checkoutDateKey(dateKeys: string[]) {
  const sorted = [...new Set(dateKeys)].filter(isValidDateKey).sort();
  return sorted.length ? addDays(sorted.at(-1)!, 1) : null;
}

/** Check-out hour for a check-in hour: 4 hours earlier, never before 8 AM. */
export function checkOutTimeFor(startTime: string) {
  const hour = Math.max(Number(startTime.slice(0, 2)) - CLEANING_HOURS, Number(EARLIEST_CHECKOUT_TIME.slice(0, 2)));
  return `${String(hour).padStart(2, "0")}:00`;
}

/** Wall-clock check-in and check-out for N days starting at startKey and startTime. */
export function stayWindow(startKey: string, startTime: string, days: number): BookingSchedule {
  return {
    checkInAt: `${startKey}T${startTime}:00`,
    checkOutAt: `${addDays(startKey, days)}T${checkOutTimeFor(startTime)}:00`,
  };
}

/** Length of a stay in hours, by wall clock. */
export function stayHours(checkInAt: string, checkOutAt: string) {
  const wall = (value: string) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
    return match ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5])) : Number.NaN;
  };
  return Math.round((wall(checkOutAt) - wall(checkInAt)) / HOUR_MS);
}

export function defaultStaySchedule(dateKeys: string[], startTime = ""): BookingSchedule | null {
  const sorted = [...new Set(dateKeys)].filter(isValidDateKey).sort();
  if (!sorted.length) return null;
  const time = START_TIME_OPTIONS.includes(startTime) ? startTime : DEFAULT_START_TIME;
  return stayWindow(sorted[0], time, sorted.length);
}

type Hold = { start: number; end: number };

/** Each stay blocks the sauna from its check-in until one service hour after check-out. */
function holdsFor(stays: StayWindow[]): Hold[] {
  return stays.map((stay) => ({
    start: stay.checkInAt.getTime(),
    end: stay.checkOutAt.getTime() + SERVICE_GAP_MS,
  }));
}

function fits(startKey: string, time: string, days: number, now: Date, holds: Hold[]) {
  const window = stayWindow(startKey, time, days);
  const start = wallInstant(window.checkInAt).getTime();
  const end = wallInstant(window.checkOutAt).getTime() + SERVICE_GAP_MS;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < now.getTime()) return false;
  return holds.every((hold) => start >= hold.end || hold.start >= end);
}

/** Start hours at which a stay of this many days fits. Same-day starts must still be in the future. */
export function startTimesFor(startKey: string, days: number, now = new Date(), stays: StayWindow[] = []) {
  if (!isValidDateKey(startKey) || !Number.isInteger(days) || days < 1 || days > MAX_RENTAL_DAYS) return [];
  const holds = holdsFor(stays);
  return START_TIME_OPTIONS.filter((time) => fits(startKey, time, days, now, holds));
}

/** Schedule for consecutive start days, or null when any rule is broken. Check-out follows from the check-in hour. */
export function calculateBookingSchedule(
  dateKeys: string[],
  startTime: string,
  _unusedCheckOutTime?: string,
  now = new Date(),
  stays: StayWindow[] = [],
): BookingSchedule | null {
  const sorted = [...new Set(dateKeys)].sort();
  if (!sorted.length || sorted.length > MAX_RENTAL_DAYS || !sorted.every(isValidDateKey)) return null;
  if (!START_TIME_OPTIONS.includes(startTime)) return null;
  for (let index = 1; index < sorted.length; index += 1) {
    if (sorted[index] !== addDays(sorted[index - 1], 1)) return null;
  }
  if (!startTimesFor(sorted[0], sorted.length, now, stays).includes(startTime)) return null;
  return stayWindow(sorted[0], startTime, sorted.length);
}

export type DayKind = "past" | "free" | "partial" | "booked";

export type DayStatus = {
  kind: DayKind;
  /** A full 24-hour day can start on this date. */
  canStart: boolean;
  /** A rental can end on this date (a day before is free for 24 hours). */
  canEnd: boolean;
  /** Earliest start time on a partly booked day, such as "17:00". */
  startFrom: string;
  /** The booked part of the day comes first, so the free part is later. */
  freeLater: boolean;
};

/** Calendar colour for one date: green, partly green, red (booked) or past. */
export function dayStatus(dateKey: string, now = new Date(), stays: StayWindow[] = []): DayStatus {
  const none = { canStart: false, canEnd: false, startFrom: "", freeLater: false };
  if (!isValidDateKey(dateKey)) return { kind: "booked", ...none };
  const today = businessDateKey(now);
  if (dateKey < today) return { kind: "past", ...none };

  const holds = holdsFor(stays);
  const starts = startTimesFor(dateKey, 1, now, stays);
  const previousDay = addDays(dateKey, -1);
  const canEnd = START_TIME_OPTIONS.some((time) => fits(previousDay, time, 1, now, holds));
  const canStart = starts.length > 0;
  if (dateKey === today && !canStart) return { kind: "past", ...none };
  if (!canStart && !canEnd) return { kind: "booked", ...none };

  // Show a hold one service hour early too, so the day before a booking reads as partly closed.
  const dayStart = wallInstant(`${dateKey}T00:00:00`).getTime();
  const dayEnd = wallInstant(`${addDays(dateKey, 1)}T00:00:00`).getTime();
  const touches = holds.some((hold) => hold.start - SERVICE_GAP_MS < dayEnd && hold.end > dayStart);
  const morningTaken = holds.some((hold) => hold.start - SERVICE_GAP_MS <= dayStart && hold.end > dayStart);
  return {
    kind: touches || !canStart ? "partial" : "free",
    canStart,
    canEnd,
    startFrom: canStart ? starts[0] : "",
    freeLater: morningTaken,
  };
}

export function formatClock(time: string) {
  const hour = Number(time.slice(0, 2));
  const minute = time.slice(3, 5);
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minute} ${suffix}`;
}

export function formatBookingDateTime(value: string) {
  if (!value) return "";
  return bookingDateTimeFormat.format(new Date(value));
}
