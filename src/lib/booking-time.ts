import { fromDateKey, toDateKey } from "./pricing";

export const CHECK_IN_OPTIONS = Array.from({ length: 15 }, (_, index) => {
  const hour = index + 8;
  return `${String(hour).padStart(2, "0")}:00`;
});

export const CHECK_OUT_OPTIONS = Array.from({ length: 16 }, (_, index) => {
  const hour = index + 7;
  return `${String(hour).padStart(2, "0")}:00`;
});

export const DEFAULT_CHECK_IN_TIME = "17:00";

/** One-day stays leave two service hours before the next same-hour check-in. */
export const ONE_DAY_CHECKOUT_BUFFER_HOURS = 2;

/** Multi-day stays keep the existing one-hour buffer before check-in. */
export const MULTI_DAY_CHECKOUT_BUFFER_HOURS = 1;

export const BUSINESS_TIME_ZONE = "America/New_York";

export const TURNOVER_MS = 3 * 60 * 60 * 1000;

const businessClockFormat = new Intl.DateTimeFormat("en-US", {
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

const clockCache = new Map<number, { dateKey: string; seconds: number }>();
const instantCache = new Map<string, number>();

export type BookingSchedule = {
  checkInAt: string;
  checkOutAt: string;
};

export type StayWindow = {
  checkInAt: Date;
  checkOutAt: Date;
};

export function checkoutDateKey(dateKeys: string[]) {
  const sortedDates = [...new Set(dateKeys)].filter(isValidDateKey).sort();
  if (!sortedDates.length) return null;
  const lastDate = fromDateKey(sortedDates.at(-1)!);
  if (sortedDates.length === 1) lastDate.setDate(lastDate.getDate() + 1);
  return toDateKey(lastDate);
}

export function defaultCheckOutTime(checkInTime: string, selectedDayCount = 2) {
  const hour = Number(checkInTime.slice(0, 2));
  if (!Number.isInteger(hour) || hour < 1) return "";
  const buffer = selectedDayCount <= 1
    ? ONE_DAY_CHECKOUT_BUFFER_HOURS
    : MULTI_DAY_CHECKOUT_BUFFER_HOURS;
  const outHour = hour - buffer;
  if (outHour < 0) return "";
  return `${String(outHour).padStart(2, "0")}:00`;
}

/** Latest allowed checkout for the selection, or null when multi-day has no extra cap. */
export function maxCheckOutTime(dateKeys: string[], checkInTime: string) {
  const unique = [...new Set(dateKeys)].filter(isValidDateKey);
  if (unique.length !== 1) return null;
  return defaultCheckOutTime(checkInTime, 1) || null;
}

export function defaultStaySchedule(dateKeys: string[], checkInTime = ""): BookingSchedule | null {
  const sortedDates = [...new Set(dateKeys)].filter(isValidDateKey).sort();
  if (!sortedDates.length) return null;
  const inTime = CHECK_IN_OPTIONS.includes(checkInTime) ? checkInTime : DEFAULT_CHECK_IN_TIME;
  const outTime = defaultCheckOutTime(inTime, sortedDates.length);
  const checkoutKey = checkoutDateKey(sortedDates);
  if (!outTime || !checkoutKey) return null;
  const firstDate = fromDateKey(sortedDates[0]);
  const checkoutDate = fromDateKey(checkoutKey);
  const checkIn = new Date(
    firstDate.getFullYear(),
    firstDate.getMonth(),
    firstDate.getDate(),
    Number(inTime.slice(0, 2)),
  );
  const checkOut = new Date(
    checkoutDate.getFullYear(),
    checkoutDate.getMonth(),
    checkoutDate.getDate(),
    Number(outTime.slice(0, 2)),
  );
  if (checkOut.getTime() <= checkIn.getTime()) return null;
  return {
    checkInAt: toLocalDateTime(checkIn),
    checkOutAt: toLocalDateTime(checkOut),
  };
}

export function calculateBookingSchedule(
  dateKeys: string[],
  checkInTime: string,
  checkOutTime: string,
  now = new Date(),
  stays: StayWindow[] = [],
): BookingSchedule | null {
  if (!dateKeys.length || !checkInTime || !checkOutTime) return null;

  const sortedDates = [...new Set(dateKeys)].sort();
  const maxOut = maxCheckOutTime(sortedDates, checkInTime);
  if (
    sortedDates.some((dateKey) => !isBookingDateSelectable(dateKey, now, stays)) ||
    !getAvailableCheckInOptions(sortedDates[0], now, stays).includes(checkInTime) ||
    !CHECK_OUT_OPTIONS.includes(checkOutTime) ||
    (maxOut !== null && checkOutTime > maxOut)
  ) {
    return null;
  }

  const firstDate = fromDateKey(sortedDates[0]);
  const checkoutKey = checkoutDateKey(sortedDates);
  if (!checkoutKey) return null;
  const checkoutDate = fromDateKey(checkoutKey);
  const checkIn = new Date(
    firstDate.getFullYear(),
    firstDate.getMonth(),
    firstDate.getDate(),
    Number(checkInTime.slice(0, 2)),
  );
  const checkOut = new Date(
    checkoutDate.getFullYear(),
    checkoutDate.getMonth(),
    checkoutDate.getDate(),
    Number(checkOutTime.slice(0, 2)),
  );
  if (checkOut.getTime() <= checkIn.getTime()) return null;

  const schedule = {
    checkInAt: toLocalDateTime(checkIn),
    checkOutAt: toLocalDateTime(checkOut),
  };
  if (scheduleConflicts(schedule.checkInAt, schedule.checkOutAt, stays)) return null;
  return schedule;
}

export function getAvailableCheckInOptions(
  dateKey: string,
  now = new Date(),
  stays: StayWindow[] = [],
) {
  if (!isValidDateKey(dateKey) || isDateOccupied(dateKey, stays)) return [];
  const businessNow = getBusinessClock(now);
  if (dateKey < businessNow.dateKey) return [];
  const earliest = earliestCheckInForDate(dateKey, stays);
  const open = dateKey > businessNow.dateKey
    ? [...CHECK_IN_OPTIONS]
    : CHECK_IN_OPTIONS.filter((time) => {
      const seconds = Number(time.slice(0, 2)) * 60 * 60;
      return seconds >= businessNow.seconds;
    });
  return open.filter((time) => time >= earliest);
}

export function checkOutOptionsForSelection(
  dateKeys: string[],
  checkInTime: string,
  now = new Date(),
  stays: StayWindow[] = [],
) {
  const window = openSelection(dateKeys, now, stays);
  if (!window || !window.opening.includes(checkInTime)) return [];
  const maxOut = maxCheckOutTime(dateKeys, checkInTime);
  return CHECK_OUT_OPTIONS.filter((time) => {
    if (maxOut !== null && time > maxOut) return false;
    return checkoutFits(window.checkInKey, checkInTime, window.checkoutKey, time, window.blocks);
  });
}

export function checkInOptionsForSelection(
  dateKeys: string[],
  now = new Date(),
  stays: StayWindow[] = [],
) {
  const window = openSelection(dateKeys, now, stays);
  if (!window) return [];
  return window.opening.filter((time) => {
    const maxOut = maxCheckOutTime(dateKeys, time);
    return CHECK_OUT_OPTIONS.some((checkout) => {
      if (maxOut !== null && checkout > maxOut) return false;
      return checkoutFits(window.checkInKey, time, window.checkoutKey, checkout, window.blocks);
    });
  });
}

export function formatClock(time: string) {
  const hour = Number(time.slice(0, 2));
  const minute = time.slice(3, 5);
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minute} ${suffix}`;
}

export function isBookingDateSelectable(
  dateKey: string,
  now = new Date(),
  stays: StayWindow[] = [],
) {
  // A day is selectable only when a full single-day stay can start there.
  // Occupied days and days with no overnight fit (UI "Closed") cannot join a range.
  return singleDayStartOptions(dateKey, now, stays).length > 0;
}

export function isDateOccupied(dateKey: string, stays: StayWindow[]) {
  return stays.some((stay) => occupancyFor(stay, dateKey) === "blocked");
}

export function scheduleConflicts(checkInAt: string, checkOutAt: string, stays: StayWindow[]) {
  const start = wallInstant(checkInAt).getTime();
  const end = wallInstant(checkOutAt).getTime() + TURNOVER_MS;
  return stays.some((stay) => {
    const stayStart = stay.checkInAt.getTime();
    const stayEnd = stay.checkOutAt.getTime() + TURNOVER_MS;
    return start < stayEnd && stayStart < end;
  });
}

export function formatBookingDateTime(value: string) {
  if (!value) return "";
  return bookingDateTimeFormat.format(new Date(value));
}

export function businessDateKey(now = new Date()) {
  return getBusinessClock(now).dateKey;
}

function getBusinessClock(now: Date) {
  const cached = clockCache.get(now.getTime());
  if (cached) return cached;
  const parts = businessClockFormat.formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  const clock = {
    dateKey: `${value("year")}-${value("month")}-${value("day")}`,
    seconds:
      Number(value("hour")) * 60 * 60 +
      Number(value("minute")) * 60 +
      Number(value("second")),
  };
  if (clockCache.size > 4000) clockCache.clear();
  clockCache.set(now.getTime(), clock);
  return clock;
}

function normalizedDateKeys(dateKeys: string[]) {
  const unique = [...new Set(dateKeys)].sort();
  if (!unique.length || unique.some((dateKey) => !isValidDateKey(dateKey))) return null;
  return unique;
}

function openSelection(dateKeys: string[], now: Date, stays: StayWindow[]) {
  const sorted = normalizedDateKeys(dateKeys);
  if (!sorted) return null;
  // Every highlighted day must itself be a valid start day. That blocks ranges
  // that pull Closed/Booked days into the selection (e.g. Dec 30–31 when Jan 1 is held).
  for (const dateKey of sorted) {
    if (!singleDayStartOptions(dateKey, now, stays).length) return null;
  }
  const opening = getAvailableCheckInOptions(sorted[0], now, stays);
  if (!opening.length) return null;
  const checkoutKey = checkoutDateKey(sorted);
  if (!checkoutKey) return null;
  const blocks = stayBlocks(stays);
  // Multi-day checkout is on the last selected day; still reject times whose
  // stay+turnover overlaps the next closed/booked hold.
  return {
    checkInKey: sorted[0],
    checkoutKey,
    opening,
    blocks,
  };
}

function singleDayStartOptions(dateKey: string, now: Date, stays: StayWindow[]) {
  const opening = getAvailableCheckInOptions(dateKey, now, stays);
  if (!opening.length) return [];
  const checkoutKey = checkoutDateKey([dateKey]);
  if (!checkoutKey) return [];
  const blocks = stayBlocks(stays);
  return opening.filter((time) => {
    const maxOut = defaultCheckOutTime(time, 1);
    if (!maxOut) return false;
    return CHECK_OUT_OPTIONS.some((checkout) =>
      checkout <= maxOut && checkoutFits(dateKey, time, checkoutKey, checkout, blocks),
    );
  });
}

function stayBlocks(stays: StayWindow[]) {
  return stays.map((stay) => ({
    start: stay.checkInAt.getTime(),
    end: stay.checkOutAt.getTime() + TURNOVER_MS,
  }));
}

function hourInstant(dateKey: string, time: string) {
  const key = `${dateKey}T${time}`;
  const cached = instantCache.get(key);
  if (cached !== undefined) return cached;
  const value = Date.parse(`${key}:00-05:00`);
  if (instantCache.size > 4000) instantCache.clear();
  instantCache.set(key, value);
  return value;
}

function checkoutFits(
  checkInKey: string,
  checkInTime: string,
  checkoutKey: string,
  checkoutTime: string,
  blocks: Array<{ start: number; end: number }>,
) {
  const start = hourInstant(checkInKey, checkInTime);
  const checkout = hourInstant(checkoutKey, checkoutTime);
  if (!(checkout > start)) return false;
  const blockedUntil = checkout + TURNOVER_MS;
  return blocks.every((block) => start >= block.end || block.start >= blockedUntil);
}

function isValidDateKey(dateKey: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateKey) && toDateKey(fromDateKey(dateKey)) === dateKey;
}

function toLocalDateTime(date: Date) {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${toDateKey(date)}T${hours}:${minutes}:00`;
}

function wallInstant(value: string) {
  return new Date(`${value}-05:00`);
}

function releaseClock(checkOutAt: Date) {
  const release = new Date(checkOutAt.getTime() + TURNOVER_MS);
  const clock = getBusinessClock(release);
  const hour = Math.floor(clock.seconds / 3600);
  const minute = Math.floor((clock.seconds % 3600) / 60);
  const second = clock.seconds % 60;
  const rounded = hour + (minute > 0 || second > 0 ? 1 : 0);
  if (rounded >= 24) return { dateKey: clock.dateKey, time: "24:00" };
  return { dateKey: clock.dateKey, time: `${String(rounded).padStart(2, "0")}:00` };
}

function occupancyFor(stay: StayWindow, dateKey: string) {
  const checkInKey = getBusinessClock(stay.checkInAt).dateKey;
  const checkOutKey = getBusinessClock(stay.checkOutAt).dateKey;
  const release = releaseClock(stay.checkOutAt);
  if (dateKey >= checkInKey && dateKey < checkOutKey) return "blocked";
  if (dateKey !== checkOutKey) return "open";
  if (release.dateKey !== checkOutKey || release.time > CHECK_IN_OPTIONS.at(-1)!) return "blocked";
  return "open";
}

function earliestCheckInForDate(dateKey: string, stays: StayWindow[]) {
  let earliest = "00:00";
  for (const stay of stays) {
    const checkOutKey = getBusinessClock(stay.checkOutAt).dateKey;
    if (dateKey !== checkOutKey) continue;
    const release = releaseClock(stay.checkOutAt);
    if (release.dateKey === dateKey && release.time > earliest) earliest = release.time;
  }
  return earliest;
}
