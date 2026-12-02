import "server-only";

import { randomBytes } from "node:crypto";
import pg from "pg";
import { calendarBlockToStay, normalizeBlockRange } from "@/lib/calendar-block-range";
import type { StayWindow } from "@/lib/booking-time";
import { ensureDatabase } from "@/lib/ensure-database";

export type CalendarBlockRecord = {
  id: string;
  startDate: string;
  endDate: string;
  reason: string | null;
  createdAt: Date;
};

export class CalendarBlockError extends Error {
  code: "dates" | "not_found" | "database";

  constructor(code: CalendarBlockError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

export async function listCalendarBlocks() {
  return withClient(async (client) => {
    const result = await client.query<CalendarBlockRecord>(
      `select id, "startDate", "endDate", reason, "createdAt"
       from "CalendarBlock"
       order by "startDate" asc, "endDate" asc, "createdAt" asc`,
    );
    return result.rows;
  });
}

async function queryCalendarBlockStays(client: pg.Client, forUpdate = false): Promise<StayWindow[]> {
  const result = await client.query<{ startDate: string; endDate: string }>(
    `select "startDate", "endDate" from "CalendarBlock"${forUpdate ? " for update" : ""}`,
  );
  return result.rows.map((row) => calendarBlockToStay(row.startDate, row.endDate));
}

export async function listCalendarBlockStays(client?: pg.Client): Promise<StayWindow[]> {
  if (client) return queryCalendarBlockStays(client);
  return withClient((owned) => queryCalendarBlockStays(owned));
}

export async function lockCalendarBlockStays(client: pg.Client): Promise<StayWindow[]> {
  return queryCalendarBlockStays(client, true);
}

export async function createCalendarBlock(input: {
  startDate: string;
  endDate: string;
  reason?: string;
}) {
  let range: { startDate: string; endDate: string };
  try {
    range = normalizeBlockRange(input.startDate, input.endDate);
  } catch {
    throw new CalendarBlockError("dates", "Choose a valid start date and an end date on or after it.");
  }
  const reason = input.reason?.trim() ? input.reason.trim().slice(0, 200) : null;
  const id = `cb_${randomBytes(12).toString("hex")}`;
  return withClient(async (client) => {
    const result = await client.query<CalendarBlockRecord>(
      `insert into "CalendarBlock" (id, "startDate", "endDate", reason)
       values ($1, $2, $3, $4)
       returning id, "startDate", "endDate", reason, "createdAt"`,
      [id, range.startDate, range.endDate, reason],
    );
    return result.rows[0];
  });
}

export async function deleteCalendarBlock(id: string) {
  if (!/^cb_[a-f0-9]{24}$/i.test(id)) {
    throw new CalendarBlockError("not_found", "That block could not be found.");
  }
  return withClient(async (client) => {
    const result = await client.query(
      `delete from "CalendarBlock" where id = $1 returning id`,
      [id],
    );
    if (!result.rowCount) {
      throw new CalendarBlockError("not_found", "That block could not be found.");
    }
    return true;
  });
}

async function withClient<T>(fn: (client: pg.Client) => Promise<T>) {
  await ensureDatabase();
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) throw new CalendarBlockError("database", "DATABASE_URL is required.");
  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 8000 });
  client.on("error", () => undefined);
  await client.connect();
  try {
    return await fn(client);
  } catch (error) {
    if (error instanceof CalendarBlockError) throw error;
    throw new CalendarBlockError("database", "The calendar block database is unavailable.");
  } finally {
    await client.end().catch(() => undefined);
  }
}
