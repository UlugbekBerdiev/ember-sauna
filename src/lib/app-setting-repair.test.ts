import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { splitSqlStatements } from "./split-sql-statements";

describe("AppSetting KV clash repair migration", () => {
  const sql = readFileSync(
    path.join(
      process.cwd(),
      "prisma/migrations/20261213023000_fix_app_setting_kv_clash/migration.sql",
    ),
    "utf8",
  );

  it("renames legacy key/value AppSetting to AppKv before creating payment settings", () => {
    expect(sql).toMatch(/column_name = 'key'/);
    expect(sql).toMatch(/RENAME TO "AppKv"/);
    expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS "AppSetting"/);
    expect(sql).toMatch(/depositPercent/);
    expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS "AppKv"/);
  });

  it("splits into executable statements with DO blocks intact", () => {
    const statements = splitSqlStatements(sql);
    expect(statements.length).toBeGreaterThanOrEqual(4);
    expect(statements.some((s) => s.includes("RENAME TO \"AppKv\""))).toBe(true);
    expect(statements.some((s) => s.includes("CREATE TABLE IF NOT EXISTS \"AppSetting\""))).toBe(
      true,
    );
  });
});
