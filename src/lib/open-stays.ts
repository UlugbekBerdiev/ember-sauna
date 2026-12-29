import "server-only";

import pg from "pg";
import { lockCalendarBlockStays, listCalendarBlockStays } from "@/lib/calendar-blocks";
import { CLOSED_BOOKING_STATUSES } from "@/lib/booking-status";
import { ensureDatabase } from "@/lib/ensure-database";
import type { StayWindow } from "@/lib/booking-time";

const closedStatusSql = CLOSED_BOOKING_STATUSES.map((status) => `'${status}'`).join(", ");
const openStaySql = `select "checkInAt", "checkOutAt" from "Booking" where status not in (${closedStatusSql})`;

export async function listOpenStays() {
  await ensureDatabase();
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) throw new Error("DATABASE_URL is required.");
  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 8000 });
  client.on("error", () => undefined);
  await client.connect();
  try {
    const [bookings, blocks] = await Promise.all([
      client.query<StayWindow>(openStaySql),
      listCalendarBlockStays(client),
    ]);
    return [...bookings.rows, ...blocks];
  } finally {
    await client.end().catch(() => undefined);
  }
}

export async function lockOpenStays(client: pg.Client) {
  // Only one booking transaction at a time may check availability and insert.
  // Without this, two payments at the same moment can both pass the check.
  await client.query("select pg_advisory_xact_lock(7272742)");
  const [bookings, blocks] = await Promise.all([
    client.query<StayWindow>(`${openStaySql} for update`),
    lockCalendarBlockStays(client),
  ]);
  return [...bookings.rows, ...blocks];
}
