import { randomInt } from "node:crypto";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function normalizePromoCode(value: string) {
  const code = value
    .trim()
    .toUpperCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^A-Z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const compact = code.replace(/-/g, "");
  if (compact.length < 4 || compact.length > 24) return "";
  return code;
}

export function applyPercentDiscount(amountCents: number, percentOff: number) {
  if (!Number.isInteger(amountCents) || amountCents < 0) {
    throw new Error("Amount is invalid.");
  }
  if (!Number.isInteger(percentOff) || percentOff < 1 || percentOff > 100) {
    throw new Error("Percent must be from 1 to 100.");
  }
  if (percentOff === 100) return { discountCents: amountCents, totalCents: 0 };
  const discountCents = Math.round((amountCents * percentOff) / 100);
  return { discountCents, totalCents: amountCents - discountCents };
}

export function generatePromoCode() {
  let suffix = "";
  for (let index = 0; index < 6; index += 1) {
    suffix += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return `EMBER-${suffix}`;
}

/** Returns a rejection reason when a stored promo cannot be applied right now. */
export function checkPromoAvailability(
  promo: { redeemedAt: Date | null; reusable: boolean; expiresAt: Date | null },
  now = new Date(),
): { code: "used" | "expired"; message: string } | null {
  if (promo.redeemedAt) {
    return {
      code: "used",
      message: promo.reusable ? "That code is no longer available." : "That code has already been used.",
    };
  }
  if (promo.expiresAt && promo.expiresAt.getTime() <= now.getTime()) {
    return { code: "expired", message: "That code has expired." };
  }
  return null;
}

/** Calendar-month expiry from an activation instant (matches SQL `now() + interval '1 month'`). */
export function promoExpiresInOneMonth(from = new Date()) {
  const expiresAt = new Date(from.getTime());
  expiresAt.setMonth(expiresAt.getMonth() + 1);
  return expiresAt;
}
