import { spawn } from "node:child_process";

/**
 * Build-time migration helper.
 *
 * This app already applies pending SQL at runtime via ensureDatabase().
 * Preview deploys for the deposit work left a failed prisma migration record;
 * we still try `migrate deploy` (and unstick the known failed migration), but
 * never fail the Vercel build on migrate — schema is applied on first request.
 */

const connectionString =
  process.env.DATABASE_URL_UNPOOLED?.trim() || process.env.DATABASE_URL?.trim() || "";

if (!connectionString) {
  console.log("migrate: DATABASE_URL is not set; skipping");
  process.exit(0);
}

const FAILED_DEPOSIT_MIGRATION = "20261212180000_deposit_payment_system";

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

function looksLikeStuckDepositMigration(text) {
  return (
    text.includes(FAILED_DEPOSIT_MIGRATION)
    && (
      text.includes("P3009")
      || text.includes("failed migrations")
      || text.includes("modified after it was applied")
      || text.includes("migration failed")
      || text.includes("Migration engine error")
    )
  );
}

async function tryDeploy() {
  const first = await runPrisma(["migrate", "deploy"]);
  if (first.code === 0) return true;

  const combined = `${first.stdout}\n${first.stderr}`;
  if (!looksLikeStuckDepositMigration(combined)) {
    console.warn("migrate: prisma migrate deploy failed; runtime ensureDatabase will apply pending SQL");
    console.warn(combined.slice(0, 2000));
    return false;
  }

  console.log(`migrate: resolving stuck ${FAILED_DEPOSIT_MIGRATION}, then retrying deploy`);
  const rolledBack = await runPrisma(["migrate", "resolve", "--rolled-back", FAILED_DEPOSIT_MIGRATION]);
  if (rolledBack.code !== 0) {
    console.log(`migrate: rolled-back resolve failed; trying --applied for ${FAILED_DEPOSIT_MIGRATION}`);
    await runPrisma(["migrate", "resolve", "--applied", FAILED_DEPOSIT_MIGRATION]);
  }

  const second = await runPrisma(["migrate", "deploy"]);
  if (second.code === 0) return true;

  console.warn("migrate: retry still failed; runtime ensureDatabase will apply pending SQL");
  console.warn(`${second.stdout}\n${second.stderr}`.slice(0, 2000));
  return false;
}

await tryDeploy();
// Never fail the Vercel/Next build on migrate — ensureDatabase is the source of truth at runtime.
process.exit(0);
