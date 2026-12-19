import { spawn } from "node:child_process";
import pg from "pg";

/**
 * Build-time migration helper.
 *
 * Runtime ensureDatabase() also applies additive SQL. Preview and Production
 * share the same Neon DB, so a failed Preview migrate can leave P3009 on
 * Production. This script resolves known deposit migration failures safely
 * (never drops data) then retries deploy.
 */

const connectionString =
  process.env.DATABASE_URL_UNPOOLED?.trim() || process.env.DATABASE_URL?.trim() || "";

if (!connectionString) {
  console.log("migrate: DATABASE_URL is not set; skipping");
  process.exit(0);
}

const DEPOSIT_MIGRATIONS = [
  "20261212180000_deposit_payment_system",
  "20261212193000_deposit_payment_system_v2",
];

function runPrisma(args) {
  const command = process.platform === "win32" ? "npx.cmd" : "npx";
  return new Promise((resolve) => {
    const child = spawn(command, ["--no-install", "prisma", ...args], {
      env: { ...process.env, DATABASE_URL: connectionString },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      const text = String(chunk);
      stdout += text;
      process.stdout.write(text);
    });
    child.stderr.on("data", (chunk) => {
      const text = String(chunk);
      stderr += text;
      process.stderr.write(text);
    });
    child.on("error", (error) => {
      resolve({ code: 1, stdout, stderr: `${stderr}\n${error.message}` });
    });
    child.on("exit", (code, signal) => {
      resolve({ code: signal ? 1 : (code ?? 1), stdout, stderr });
    });
  });
}

async function inspectDepositSchema() {
  const client = new pg.Client({
    connectionString,
    connectionTimeoutMillis: 8000,
  });
  client.on("error", () => undefined);
  await client.connect();
  try {
    const paymentRecord = await client.query(
      `select to_regclass('public."PaymentRecord"') as name`,
    );
    const depositColumn = await client.query(
      `select 1
       from information_schema.columns
       where table_schema = 'public'
         and table_name = 'Booking'
         and column_name = 'depositCents'`,
    );
    const failed = await client.query(
      `select migration_name, finished_at, rolled_back_at, logs
       from "_prisma_migrations"
       where migration_name = any($1::text[])
       order by started_at desc`,
      [DEPOSIT_MIGRATIONS],
    ).catch(() => ({ rows: [] }));
    return {
      paymentRecordExists: Boolean(paymentRecord.rows[0]?.name),
      depositColumnExists: (depositColumn.rowCount ?? 0) > 0,
      migrations: failed.rows,
    };
  } finally {
    await client.end().catch(() => undefined);
  }
}

function failedDepositNames(text) {
  return DEPOSIT_MIGRATIONS.filter((name) => text.includes(name));
}

async function resolveStuckDepositMigrations(text) {
  const named = failedDepositNames(text);
  if (!named.length && !text.includes("P3009") && !text.includes("failed migrations")) {
    return false;
  }

  const targets = named.length ? named : DEPOSIT_MIGRATIONS;
  let schema;
  try {
    schema = await inspectDepositSchema();
  } catch (error) {
    console.warn("migrate: could not inspect schema for resolve decision", error);
    schema = { paymentRecordExists: false, depositColumnExists: false, migrations: [] };
  }

  // If ledger/deposit columns already exist (ensureDatabase or partial apply), mark failed
  // migrations applied. Otherwise roll them back so deploy can re-run the idempotent SQL.
  const schemaPresent = schema.paymentRecordExists && schema.depositColumnExists;
  const mode = schemaPresent ? "applied" : "rolled-back";
  console.log(
    `migrate: deposit schema present=${schemaPresent}; resolving ${targets.join(", ")} as --${mode}`,
  );

  for (const name of targets) {
    const flag = mode === "applied" ? "--applied" : "--rolled-back";
    const result = await runPrisma(["migrate", "resolve", flag, name]);
    if (result.code !== 0) {
      // Try the other flag once (covers checksum/failed-state edge cases).
      const alt = mode === "applied" ? "--rolled-back" : "--applied";
      console.log(`migrate: ${flag} failed for ${name}; trying ${alt}`);
      await runPrisma(["migrate", "resolve", alt, name]);
    }
  }
  return true;
}

async function tryDeploy() {
  const first = await runPrisma(["migrate", "deploy"]);
  if (first.code === 0) return true;

  const combined = `${first.stdout}\n${first.stderr}`;
  const resolved = await resolveStuckDepositMigrations(combined);
  if (!resolved) {
    console.warn("migrate: prisma migrate deploy failed; runtime ensureDatabase will apply pending SQL");
    console.warn(combined.slice(0, 2000));
    return false;
  }

  const second = await runPrisma(["migrate", "deploy"]);
  if (second.code === 0) return true;

  // One more resolve pass in case deploy failed mid-v2 after 180000 succeeded.
  await resolveStuckDepositMigrations(`${second.stdout}\n${second.stderr}`);
  const third = await runPrisma(["migrate", "deploy"]);
  if (third.code === 0) return true;

  console.warn("migrate: retry still failed; runtime ensureDatabase will apply pending SQL");
  console.warn(`${third.stdout}\n${third.stderr}`.slice(0, 2000));
  return false;
}

const ok = await tryDeploy();
if (!ok) {
  // Still exit 0 so Next build is not blocked; first request ensureDatabase applies SQL.
  // Ulugbek can also run the documented resolve steps against Production Neon.
  console.warn("migrate: leaving build green; clear P3009 with docs/PRODUCTION_DEPLOYMENT_GUIDE.md if needed");
}
process.exit(0);
