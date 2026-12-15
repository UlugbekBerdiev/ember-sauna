import { fromDateKey, toDateKey } from "@/lib/pricing";
import { SERVICE_GAP_MS, wallInstant, type StayWindow } from "@/lib/booking-time";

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

/**
 * Turn an inclusive blocked date range into a stay window that holds the sauna
 * from midnight on the first day until midnight after the last day. The service
 * hour is built in, so the window closes exactly at those two midnights.
 */
export function calendarBlockToStay(startDate: string, endDate: string): StayWindow {
  const { startDate: start, endDate: end } = normalizeBlockRange(startDate, endDate);
  const dayAfterEnd = fromDateKey(end);
  dayAfterEnd.setDate(dayAfterEnd.getDate() + 1);
  const checkoutKey = toDateKey(dayAfterEnd);
  return {
    checkInAt: new Date(wallInstant(`${start}T00:00:00`).getTime() + SERVICE_GAP_MS),
    checkOutAt: new Date(wallInstant(`${checkoutKey}T00:00:00`).getTime() - SERVICE_GAP_MS),
  };
}
