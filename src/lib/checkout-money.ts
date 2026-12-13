import { applyPercentDiscount, normalizePromoCode } from "@/lib/promo-code";
import { calculateDepositCents, calculateRemainingCents } from "@/lib/payment-math";

/** Resolve the promo code locked on a checkout draft (column first, then payload). */
export function resolveDraftPromoCode(input: {
  promoCode?: string | null;
  payloadCode?: string | null;
}) {
  const fromColumn = input.promoCode?.trim() ? normalizePromoCode(input.promoCode) : "";
  if (fromColumn) return fromColumn;
  const fromPayload = input.payloadCode?.trim() ? normalizePromoCode(input.payloadCode) : "";
  return fromPayload || null;
}

/**
 * Final rental / deposit / remaining after multi-day pricing and an optional percent promo.
 * Admin remaining, balance Checkout, and emails must all use these discounted figures.
 */
export function finalizeCheckoutMoney(input: {
  pricedTotalCents: number;
  percentOff?: number | null;
  depositPercent: number;
}) {
  const pricedTotalCents = input.pricedTotalCents;
  if (!Number.isInteger(pricedTotalCents) || pricedTotalCents < 0) {
    throw new Error("pricedTotalCents must be a non-negative integer.");
  }
  const percentOff = input.percentOff ?? null;
  const discounted =
    percentOff == null
      ? { discountCents: 0, totalCents: pricedTotalCents }
      : applyPercentDiscount(pricedTotalCents, percentOff);
  const depositCents = calculateDepositCents(discounted.totalCents, input.depositPercent);
  const remainingCents = calculateRemainingCents(discounted.totalCents, depositCents);
  return {
    totalCents: discounted.totalCents,
    promoDiscountCents: discounted.discountCents,
    depositCents,
    remainingCents,
  };
}
