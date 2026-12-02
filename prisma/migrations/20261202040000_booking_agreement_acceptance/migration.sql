ALTER TABLE "Booking"
  ADD COLUMN IF NOT EXISTS "agreementAccepted" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "agreementVersion" TEXT,
  ADD COLUMN IF NOT EXISTS "agreementTitle" TEXT,
  ADD COLUMN IF NOT EXISTS "agreementAcceptedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "agreementTextSnapshot" TEXT,
  ADD COLUMN IF NOT EXISTS "agreementInviteToken" TEXT,
  ADD COLUMN IF NOT EXISTS "agreementInviteSentAt" TIMESTAMP(3);

CREATE UNIQUE INDEX IF NOT EXISTS "Booking_agreementInviteToken_key"
  ON "Booking"("agreementInviteToken");
