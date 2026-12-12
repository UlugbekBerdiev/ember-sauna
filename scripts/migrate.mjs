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

const first = await runPrisma(["migrate", "deploy"]);
if (first.code === 0) {
  process.exit(0);
}

const combined = `${first.stdout}\n${first.stderr}`;
const blockedByFailedDeposit =
  combined.includes(FAILED_DEPOSIT_MIGRATION)
  && (combined.includes("P3009") || combined.includes("failed migrations"));

if (!blockedByFailedDeposit) {
  process.exit(first.code);
}

// First Preview attempt failed mid-migration (enum cast). Mark rolled back, then retry with fixed SQL.
console.log(`migrate: resolving failed ${FAILED_DEPOSIT_MIGRATION} as rolled-back, then retrying deploy`);
const resolved = await runPrisma(["migrate", "resolve", "--rolled-back", FAILED_DEPOSIT_MIGRATION]);
if (resolved.code !== 0) {
  process.exit(resolved.code);
}

const second = await runPrisma(["migrate", "deploy"]);
process.exit(second.code);
