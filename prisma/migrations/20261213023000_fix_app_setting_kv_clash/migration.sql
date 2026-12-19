-- session-secret.ts historically created "AppSetting"(key, value).
-- Deposit payments need "AppSetting"(id, depositPercent, paymentMode).
-- CREATE TABLE IF NOT EXISTS was a no-op on the KV table, so Prisma upserts failed
-- and /api/checkout/payment-intent returned "booking database is unavailable".
--
-- Important: RENAME TABLE keeps the old primary-key constraint name
-- ("AppSetting_pkey" on AppKv). Recreating "AppSetting" with the same
-- constraint name fails — rename the constraint first.

DO $$ BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'AppSetting'
      AND column_name = 'key'
  ) THEN
    IF to_regclass('public."AppKv"') IS NULL THEN
      ALTER TABLE "AppSetting" RENAME TO "AppKv";
    ELSE
      INSERT INTO "AppKv" (key, value)
      SELECT key, value FROM "AppSetting"
      ON CONFLICT (key) DO NOTHING;
      DROP TABLE "AppSetting";
    END IF;
  END IF;
END $$;

-- After rename (or a prior partial repair), free the payment table's PK name.
DO $$ BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'AppKv'
      AND c.conname = 'AppSetting_pkey'
  ) THEN
    ALTER TABLE "AppKv" RENAME CONSTRAINT "AppSetting_pkey" TO "AppKv_pkey";
  END IF;
END $$;

DO $$ BEGIN
  CREATE TYPE "PaymentMode" AS ENUM ('test', 'live');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "AppSetting" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "depositPercent" INTEGER NOT NULL DEFAULT 30,
    "paymentMode" "PaymentMode" NOT NULL DEFAULT 'test',
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppSetting_pkey" PRIMARY KEY ("id")
);

INSERT INTO "AppSetting" ("id", "depositPercent", "paymentMode", "updatedAt")
VALUES (1, 30, 'test'::"PaymentMode", CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

CREATE TABLE IF NOT EXISTS "AppKv" (
    key text PRIMARY KEY,
    value text NOT NULL
);
