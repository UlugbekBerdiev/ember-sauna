import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import { splitSqlStatements } from "@/lib/split-sql-statements";

let pending: Promise<void> | undefined;

export function ensureDatabase() {
  pending ??= applyMigrations().catch((error: unknown) => {
    pending = undefined;
    throw error;
  });
  return pending;
}

function openClient(connectionString: string) {
  const client = new pg.Client({
    connectionString,
    connectionTimeoutMillis: 8000,
  });
  client.on("error", () => undefined);
  return client;
}

async function applyMigrations() {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED?.trim() || process.env.DATABASE_URL?.trim();
  if (!connectionString) throw new Error("DATABASE_URL is required.");

  const client = openClient(connectionString);
  await client.connect();
  try {
    await client.query("select pg_advisory_lock(7272741)").catch(() => undefined);
    const adminTable = await client.query<{ name: string | null }>(
      `select to_regclass('public."AdminUser"') as name`,
    );
    if (!adminTable.rows[0]?.name) {
      await applyMigrationFile(client, "20261118045904_init_admin");
      await applyMigrationFile(client, "20261118122500_add_admin_session_version");
    } else {
      const sessionVersion = await client.query(
        `select 1
         from information_schema.columns
         where table_schema = 'public'
           and table_name = 'AdminUser'
           and column_name = 'sessionVersion'`,
      );
      if (sessionVersion.rowCount === 0) {
        await applyMigrationFile(client, "20261118122500_add_admin_session_version");
      }
    }

    const promo = await client.query<{ name: string | null }>(
      `select to_regclass('public."PromoCode"') as name`,
    );
    if (!promo.rows[0]?.name) {
      await applyMigrationFile(client, "20261119030000_add_promo_code");
    }

    const draft = await client.query<{ name: string | null }>(
      `select to_regclass('public."CheckoutDraft"') as name`,
    );
    if (!draft.rows[0]?.name) {
      await applyMigrationFile(client, "20261120140000_add_checkout_draft");
    }

    const bookingStatuses = await client.query<{ typname: string | null }>(
      `select t.typname
       from pg_type t
       join pg_enum e on e.enumtypid = t.oid
       where t.typname = 'BookingStatus' and e.enumlabel = 'PENDING_REVIEW'
       limit 1`,
    );
    if (!bookingStatuses.rows[0]?.typname) {
      await applyMigrationFile(client, "20261201160000_booking_review_status");
    }

    const calendarBlock = await client.query<{ name: string | null }>(
      `select to_regclass('public."CalendarBlock"') as name`,
    );
    if (!calendarBlock.rows[0]?.name) {
      await applyMigrationFile(client, "20261202020000_add_calendar_block");
    }

    const agreementColumn = await client.query(
      `select 1
       from information_schema.columns
       where table_schema = 'public'
         and table_name = 'Booking'
         and column_name = 'agreementAccepted'`,
    );
    if (agreementColumn.rowCount === 0) {
      await applyMigrationFile(client, "20261202040000_booking_agreement_acceptance");
    }

    const promoReusable = await client.query(
      `select 1
       from information_schema.columns
       where table_schema = 'public'
         and table_name = 'PromoCode'
         and column_name = 'reusable'`,
    );
    if (promoReusable.rowCount === 0) {
      await applyMigrationFile(client, "20261203010000_promo_reusable_ember20");
    }

    // Rename legacy session-secret KV "AppSetting" before deposit SQL, otherwise
    // CREATE TABLE IF NOT EXISTS is a no-op and payment settings upserts fail.
    await repairAppSettingKvClash(client);

    const depositColumn = await client.query(
      `select 1
       from information_schema.columns
       where table_schema = 'public'
         and table_name = 'Booking'
         and column_name = 'depositCents'`,
    );
    const paymentRecord = await client.query<{ name: string | null }>(
      `select to_regclass('public."PaymentRecord"') as name`,
    );
    if (depositColumn.rowCount === 0 || !paymentRecord.rows[0]?.name) {
      // Prefer the fixed v2 migration (enum casts). The 180000 file is a no-op supersession.
      await applyMigrationFile(client, "20261212193000_deposit_payment_system_v2");
    }

    // Always re-check: v2 may have been skipped after a partial apply left PaymentRecord
    // in place while AppSetting was still the KV table.
    await repairAppSettingKvClash(client);
  } finally {
    await client.query("select pg_advisory_unlock(7272741)").catch(() => undefined);
    await client.end().catch(() => undefined);
  }
}

/** Move session-secret KV off AppSetting and ensure payment settings singleton exists. */
async function repairAppSettingKvClash(client: pg.Client) {
  await applyMigrationFile(client, "20261213023000_fix_app_setting_kv_clash");
}

async function applyMigrationFile(client: pg.Client, directory: string) {
  const sql = await readFile(
    path.join(process.cwd(), "prisma", "migrations", directory, "migration.sql"),
    "utf8",
  );
  for (const statement of splitSqlStatements(sql)) {
    await client.query(statement);
  }
}
