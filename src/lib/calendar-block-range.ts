import { fromDateKey, toDateKey } from "@/lib/pricing";
import type { StayWindow } from "@/lib/booking-time";

const dateKeyPattern = /^\d{4}-\d{2}-\d{2}$/;

export function isValidBlockDateKey(dateKey: string) {
  return dateKeyPattern.test(dateKey) && toDateKey(fromDateKey(dateKey)) === dateKey;
}

export function normalizeBlockRange(startDate: string, endDate: string) {
  const start = startDate.trim();
  const end = (endDate.trim() || startDate.trim());
  if (!isValidBlockDateKey(start) || !isValidBlockDateKey(end) || end < start) {
    throw new Error("Choose a valid start date and an end date on or after it.");
  }
  return { startDate: start, endDate: end };
}

/** Turn an inclusive blocked date range into a stay window the public calendar treats as occupied. */
export function calendarBlockToStay(startDate: string, endDate: string): StayWindow {
  const { startDate: start, endDate: end } = normalizeBlockRange(startDate, endDate);
  const dayAfterEnd = fromDateKey(end);
  dayAfterEnd.setDate(dayAfterEnd.getDate() + 1);
  const checkoutKey = toDateKey(dayAfterEnd);
  return {
    checkInAt: new Date(`${start}T08:00:00-05:00`),
    checkOutAt: new Date(`${checkoutKey}T07:00:00-05:00`),
  };
}
