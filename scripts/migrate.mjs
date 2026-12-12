import { spawn } from "node:child_process";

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

const first = await runPrisma(["migrate", "deploy"]);
if (first.code === 0) {
  process.exit(0);
}

const combined = `${first.stdout}\n${first.stderr}`;
if (!looksLikeStuckDepositMigration(combined)) {
  process.exit(first.code);
}

// First Preview attempt(s) failed on enum casts / left a failed or checksum-stuck migration.
console.log(`migrate: resolving stuck ${FAILED_DEPOSIT_MIGRATION}, then retrying deploy`);
const rolledBack = await runPrisma(["migrate", "resolve", "--rolled-back", FAILED_DEPOSIT_MIGRATION]);
if (rolledBack.code !== 0) {
  // If it was already applied with a bad checksum, try marking applied after we replaced it with a no-op.
  console.log(`migrate: rolled-back resolve failed; trying --applied for ${FAILED_DEPOSIT_MIGRATION}`);
  const applied = await runPrisma(["migrate", "resolve", "--applied", FAILED_DEPOSIT_MIGRATION]);
  if (applied.code !== 0) {
    process.exit(applied.code);
  }
}

const second = await runPrisma(["migrate", "deploy"]);
process.exit(second.code);
