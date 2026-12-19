export type DailyRate = {
  weekday: number;
  friday: number;
  weekend: number;
};

export const PLACEHOLDER_RATES: DailyRate = {
  weekday: 35000,
  friday: 40000,
  weekend: 45000,
};

export const DISCOUNTS: Readonly<Record<number, number>> = {
  1: 0,
  2: 0.2,
  3: 0.3,
  4: 0.4,
};

/** Display rows for home / marketing rate tables — amounts stay in PLACEHOLDER_RATES. */
export const DAILY_RATE_ROWS = [
  { label: "Monday—Thursday", amountKey: "weekday" as const },
  { label: "Friday", amountKey: "friday" as const },
  { label: "Saturday—Sunday", amountKey: "weekend" as const },
] as const;

export function getDailyRateRows(rates: DailyRate = PLACEHOLDER_RATES) {
  return DAILY_RATE_ROWS.map(({ label, amountKey }) => ({
    label,
    amountCents: rates[amountKey],
  }));
}

/** Compact multi-day line for marketing surfaces (home pricing band). */
export function formatMultiDayDiscountSummary() {
  return [
    `2 days ${Math.round(DISCOUNTS[2]! * 100)}% off`,
    `3 days ${Math.round(DISCOUNTS[3]! * 100)}% off`,
    `4+ days ${Math.round(DISCOUNTS[4]! * 100)}% off`,
  ].join(" · ");
}

export function getDailyRate(date: Date, rates = PLACEHOLDER_RATES) {
  const day = date.getDay();
  if (day === 5) return rates.friday;
  if (day === 0 || day === 6) return rates.weekend;
  return rates.weekday;
}

export function getDiscountRate(dayCount: number) {
  if (dayCount < 1) return 0;
  return DISCOUNTS[Math.min(dayCount, 4)] ?? 0;
}

export function calculateRentalPrice(dates: Date[], rates = PLACEHOLDER_RATES) {
  const uniqueDates = [...new Map(dates.map((date) => [toDateKey(date), date])).values()];
  const lineItems = uniqueDates
    .sort((a, b) => a.getTime() - b.getTime())
    .map((date) => ({ date, amount: getDailyRate(date, rates) }));
  const subtotal = lineItems.reduce((sum, item) => sum + item.amount, 0);
  const discountRate = getDiscountRate(lineItems.length);
  const discount = Math.round(subtotal * discountRate);

  return {
    lineItems,
    subtotal,
    discountRate,
    discount,
    total: subtotal - discount,
  };
}

export function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function fromDateKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** Format integer cents as USD with cents visible (e.g. 450 → "$4.50"). */
export function formatCurrency(cents: number) {
  const amount = Number.isFinite(cents) ? cents / 100 : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function rentalDayCount(checkInAt: string, checkOutAt: string) {
  const start = wallUtc(checkInAt);
  const end = wallUtc(checkOutAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
  const elapsed = end - start;
  const fullDays = Math.floor(elapsed / DAY_MS);
  return fullDays + (elapsed % DAY_MS > 0 ? 1 : 0);
}

export function billableDateKeys(selectedDateKeys: string[], checkInAt: string, checkOutAt: string) {
  const count = rentalDayCount(checkInAt, checkOutAt);
  const startKey = dateKeyFromDateTime(checkInAt) ?? firstValidDateKey(selectedDateKeys);
  if (!startKey || count < 1) return [];
  const keys: string[] = [];
  const cursor = fromDateKey(startKey);
  while (keys.length < count) {
    keys.push(toDateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return keys;
}

export function stayLengthNote(selectedCount: number, billedCount: number) {
  if (!selectedCount || !billedCount || selectedCount === billedCount) return "";
  if (billedCount < selectedCount) {
    return `This stay is priced as a ${billedCount}-day rental based on check-in to check-out time, not the ${selectedCount} highlighted dates.`;
  }
  return `This stay runs past ${selectedCount * 24} hours, so it is priced as a ${billedCount}-day rental.`;
}

function dateKeyFromDateTime(value: string) {
  const match = /^(\d{4}-\d{2}-\d{2})T/.exec(value);
  if (!match) return null;
  const key = match[1];
  return toDateKey(fromDateKey(key)) === key ? key : null;
}

function firstValidDateKey(dateKeys: string[]) {
  return [...new Set(dateKeys)]
    .filter((key) => /^\d{4}-\d{2}-\d{2}$/.test(key) && toDateKey(fromDateKey(key)) === key)
    .sort()[0] ?? null;
}

function wallUtc(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(value);
  if (!match) return Number.NaN;
  const [, year, month, day, hour, minute, second] = match;
  return Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second ?? 0));
}
