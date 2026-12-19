-- Deposit payment system: additive enums, booking deposit fields, ledger, settings.
-- Safe for existing rows: defaults preserve prior full-pay bookings as PAID.

ALTER TABLE "CheckoutDraft"
  ADD COLUMN IF NOT EXISTS "totalCents" INTEGER,
  ADD COLUMN IF NOT EXISTS "depositPercent" INTEGER DEFAULT 30;

ALTER TYPE "BookingStatus" ADD VALUE IF NOT EXISTS 'SCHEDULED_FOR_DELIVERY';
ALTER TYPE "BookingStatus" ADD VALUE IF NOT EXISTS 'OUT_FOR_DELIVERY';
ALTER TYPE "BookingStatus" ADD VALUE IF NOT EXISTS 'DELIVERED_SETUP_COMPLETED';

ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'PENDING_DEPOSIT';
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'DEPOSIT_PAID';
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'BALANCE_DUE';
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'PARTIALLY_PAID';
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'FULLY_PAID';
ALTER TYPE "PaymentStatus" ADD VALUE IF NOT EXISTS 'PARTIALLY_REFUNDED';

DO $$ BEGIN
  CREATE TYPE "PaymentKind" AS ENUM ('DEPOSIT', 'BALANCE', 'REFUND');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "PaymentMethod" AS ENUM ('CARD', 'CASH', 'PAYMENT_LINK', 'TERMINAL');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "PaymentRecordStatus" AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED', 'CANCELED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "PaymentMode" AS ENUM ('test', 'live');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "Booking"
  ADD COLUMN IF NOT EXISTS "depositPercentSnapshot" INTEGER NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS "depositCents" INTEGER NOT NULL DEFAULT 0;

UPDATE "Booking"
SET "depositCents" = "totalCents",
    "depositPercentSnapshot" = 100
WHERE "paymentStatus" = 'PAID'
  AND "depositCents" = 0
  AND "totalCents" > 0;

CREATE TABLE IF NOT EXISTS "PaymentRecord" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "kind" "PaymentKind" NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "status" "PaymentRecordStatus" NOT NULL DEFAULT 'PENDING',
    "amountCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'usd',
    "stripePaymentIntentId" TEXT,
    "stripeCheckoutSessionId" TEXT,
    "stripeChargeId" TEXT,
    "cashReceiptNumber" TEXT,
    "note" TEXT,
    "paidAt" TIMESTAMP(3),
    "recordedByAdminId" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentRecord_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "PaymentRecord_stripePaymentIntentId_key"
  ON "PaymentRecord"("stripePaymentIntentId");
CREATE UNIQUE INDEX IF NOT EXISTS "PaymentRecord_stripeCheckoutSessionId_key"
  ON "PaymentRecord"("stripeCheckoutSessionId");
CREATE UNIQUE INDEX IF NOT EXISTS "PaymentRecord_cashReceiptNumber_key"
  ON "PaymentRecord"("cashReceiptNumber");
CREATE UNIQUE INDEX IF NOT EXISTS "PaymentRecord_idempotencyKey_key"
  ON "PaymentRecord"("idempotencyKey");
CREATE INDEX IF NOT EXISTS "PaymentRecord_bookingId_createdAt_idx"
  ON "PaymentRecord"("bookingId", "createdAt");
CREATE INDEX IF NOT EXISTS "PaymentRecord_status_idx"
  ON "PaymentRecord"("status");
CREATE INDEX IF NOT EXISTS "Booking_paymentStatus_idx"
  ON "Booking"("paymentStatus");

DO $$ BEGIN
  ALTER TABLE "PaymentRecord"
    ADD CONSTRAINT "PaymentRecord_bookingId_fkey"
    FOREIGN KEY ("bookingId") REFERENCES "Booking"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "PaymentRecord"
    ADD CONSTRAINT "PaymentRecord_recordedByAdminId_fkey"
    FOREIGN KEY ("recordedByAdminId") REFERENCES "AdminUser"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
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

-- Backfill ledger rows for legacy full card payments (idempotent).
-- Skip rows that already have the same idempotency key OR the same Stripe PI
-- (Preview ensureDatabase may have inserted these before prisma migrate ran).
INSERT INTO "PaymentRecord" (
  "id", "bookingId", "kind", "method", "status", "amountCents", "currency",
  "stripePaymentIntentId", "paidAt", "idempotencyKey", "createdAt", "updatedAt"
)
SELECT
  gen_random_uuid()::text,
  b.id,
  'DEPOSIT'::"PaymentKind",
  CASE
    WHEN b."stripeReference" IS NULL THEN 'CASH'::"PaymentMethod"
    ELSE 'CARD'::"PaymentMethod"
  END,
  'SUCCEEDED'::"PaymentRecordStatus",
  b."totalCents",
  'usd',
  b."stripeReference",
  b."createdAt",
  'legacy-full:' || b.id,
  b."createdAt",
  CURRENT_TIMESTAMP
FROM "Booking" b
WHERE b."paymentStatus" = 'PAID'
  AND b."totalCents" > 0
  AND NOT EXISTS (
    SELECT 1 FROM "PaymentRecord" p WHERE p."idempotencyKey" = 'legacy-full:' || b.id
  )
  AND (
    b."stripeReference" IS NULL
    OR NOT EXISTS (
      SELECT 1 FROM "PaymentRecord" p WHERE p."stripePaymentIntentId" = b."stripeReference"
    )
  )
ON CONFLICT ("idempotencyKey") DO NOTHING;
