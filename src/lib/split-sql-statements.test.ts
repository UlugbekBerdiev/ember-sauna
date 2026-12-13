import { describe, expect, it } from "vitest";
import { splitSqlStatements } from "./split-sql-statements";

describe("splitSqlStatements", () => {
  it("keeps dollar-quoted DO blocks as one statement", () => {
    const sql = `
DO $$ BEGIN
  CREATE TYPE "PaymentKind" AS ENUM ('DEPOSIT', 'BALANCE', 'REFUND');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "depositCents" INTEGER NOT NULL DEFAULT 0;
`;
    const statements = splitSqlStatements(sql);
    expect(statements).toHaveLength(2);
    expect(statements[0]).toContain("CREATE TYPE \"PaymentKind\"");
    expect(statements[0]).toContain("END $$");
    expect(statements[1]).toContain("depositCents");
  });
});
