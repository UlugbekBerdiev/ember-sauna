/** Normalize Booking.perDayPriceSnapshot JSON for admin detail rendering. */

export type AdminPriceSnapshotLine = {
  date: string;
  amountCents: number;
};

/**
 * Prisma Json can be null/object/string; never call `.map` on it blindly.
 * Invalid or partial rows are skipped so one bad line cannot take down the page.
 */
export function normalizeAdminPriceSnapshot(value: unknown): AdminPriceSnapshotLine[] {
  if (!Array.isArray(value)) return [];
  const lines: AdminPriceSnapshotLine[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object") continue;
    const date = "date" in row ? String((row as { date: unknown }).date ?? "") : "";
    const amountRaw = "amountCents" in row ? (row as { amountCents: unknown }).amountCents : null;
    const amountCents = typeof amountRaw === "number" ? amountRaw : Number(amountRaw);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(amountCents)) continue;
    lines.push({ date, amountCents });
  }
  return lines;
}

/** Safe America/New_York day label; returns the raw key if Date would throw. */
export function formatAdminPriceSnapshotDate(dateKey: string) {
  try {
    const date = new Date(`${dateKey}T12:00:00-05:00`);
    if (Number.isNaN(date.getTime())) return dateKey;
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  } catch {
    return dateKey;
  }
}
