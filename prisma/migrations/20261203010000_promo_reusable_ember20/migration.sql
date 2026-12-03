-- Reusable / expiring promo codes + site-wide EMBER20 (20% off for 1 month from activation).
ALTER TABLE "PromoCode" ADD COLUMN IF NOT EXISTS "reusable" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PromoCode" ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3);

INSERT INTO "PromoCode" (id, code, "percentOff", "createdAt", reusable, "expiresAt")
VALUES (
  gen_random_uuid()::text,
  'EMBER20',
  20,
  CURRENT_TIMESTAMP,
  true,
  CURRENT_TIMESTAMP + INTERVAL '1 month'
)
ON CONFLICT ("code") DO NOTHING;
