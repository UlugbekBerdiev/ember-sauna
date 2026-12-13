import "server-only";

import { prisma } from "@/lib/db";
import { ensureDatabase } from "@/lib/ensure-database";
import { clampDepositPercent, DEFAULT_DEPOSIT_PERCENT } from "@/lib/payment-math";

export type PaymentModeValue = "test" | "live";

export async function getAppPaymentSettings() {
  await ensureDatabase();
  const row = await prisma.appSetting.upsert({
    where: { id: 1 },
    create: { id: 1, depositPercent: DEFAULT_DEPOSIT_PERCENT, paymentMode: "test" },
    update: {},
  });
  return {
    depositPercent: clampDepositPercent(row.depositPercent),
    paymentMode: row.paymentMode as PaymentModeValue,
  };
}

export async function updateDepositPercent(percent: number) {
  await ensureDatabase();
  const depositPercent = clampDepositPercent(percent);
  if (depositPercent !== percent) {
    throw new Error("Deposit percent must be a whole number from 1 to 100.");
  }
  return prisma.appSetting.upsert({
    where: { id: 1 },
    create: { id: 1, depositPercent, paymentMode: "test" },
    update: { depositPercent },
  });
}

export async function updatePaymentMode(mode: PaymentModeValue) {
  await ensureDatabase();
  if (mode !== "test" && mode !== "live") {
    throw new Error("Payment mode must be test or live.");
  }
  return prisma.appSetting.upsert({
    where: { id: 1 },
    create: { id: 1, depositPercent: DEFAULT_DEPOSIT_PERCENT, paymentMode: mode },
    update: { paymentMode: mode },
  });
}
