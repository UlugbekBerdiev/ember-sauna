/** Pure deposit / balance helpers — safe to import from client or server. */

export const DEFAULT_DEPOSIT_PERCENT = 30;

export function clampDepositPercent(percent: number) {
  if (!Number.isInteger(percent) || percent < 1 || percent > 100) {
    return DEFAULT_DEPOSIT_PERCENT;
  }
  return percent;
}

/** Deposit due today from the final discounted total (cents). */
export function calculateDepositCents(totalCents: number, depositPercent: number) {
  if (!Number.isInteger(totalCents) || totalCents < 0) {
    throw new Error("totalCents must be a non-negative integer.");
  }
  if (totalCents === 0) return 0;
  const percent = clampDepositPercent(depositPercent);
  if (percent >= 100) return totalCents;
  const deposit = Math.round((totalCents * percent) / 100);
  // Keep a positive remaining balance when percent < 100 and total is large enough.
  if (deposit >= totalCents && totalCents > 1) return totalCents - 1;
  return Math.max(deposit, totalCents > 0 ? 1 : 0);
}

export function calculateRemainingCents(totalCents: number, amountPaidNetCents: number) {
  return Math.max(0, totalCents - Math.max(0, amountPaidNetCents));
}

export type LedgerLike = {
  kind: "DEPOSIT" | "BALANCE" | "REFUND";
  status: "PENDING" | "SUCCEEDED" | "FAILED" | "CANCELED";
  amountCents: number;
};

export function sumSucceededCredits(records: LedgerLike[]) {
  let paid = 0;
  let refunded = 0;
  for (const row of records) {
    if (row.status !== "SUCCEEDED") continue;
    if (row.kind === "REFUND") refunded += row.amountCents;
    else paid += row.amountCents;
  }
  return { paidCents: paid, refundedCents: refunded, netPaidCents: paid - refunded };
}

export type DerivedPaymentStatus =
  | "PENDING_DEPOSIT"
  | "DEPOSIT_PAID"
  | "BALANCE_DUE"
  | "PARTIALLY_PAID"
  | "FULLY_PAID"
  | "PAID"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED"
  | "PENDING"
  | "FAILED";

/**
 * Derive payment status from rental total + ledger.
 * `delivered` means setup completed so remaining balance is actively due.
 */
export function derivePaymentStatus(input: {
  totalCents: number;
  depositCents: number;
  records: LedgerLike[];
  delivered?: boolean;
  legacyStatus?: string;
}): DerivedPaymentStatus {
  const { paidCents, refundedCents, netPaidCents } = sumSucceededCredits(input.records);
  const remaining = calculateRemainingCents(input.totalCents, netPaidCents);

  if (input.totalCents === 0) return "FULLY_PAID";

  if (refundedCents > 0 && netPaidCents <= 0) return "REFUNDED";
  if (refundedCents > 0 && remaining > 0) return "PARTIALLY_REFUNDED";
  if (refundedCents > 0 && remaining === 0) return "PARTIALLY_REFUNDED";

  if (remaining === 0 && paidCents > 0) {
    // Preserve legacy PAID label compatibility when the whole rental was collected as one charge.
    if (input.legacyStatus === "PAID" && paidCents === input.totalCents && refundedCents === 0) {
      return "PAID";
    }
    return "FULLY_PAID";
  }

  if (paidCents === 0) return "PENDING_DEPOSIT";

  if (remaining > 0) {
    if (input.delivered) {
      if (netPaidCents > input.depositCents) return "PARTIALLY_PAID";
      if (netPaidCents >= input.depositCents) return "BALANCE_DUE";
      return "PARTIALLY_PAID";
    }
    if (netPaidCents >= input.depositCents) return "DEPOSIT_PAID";
    return "PARTIALLY_PAID";
  }

  return "FULLY_PAID";
}

export function paymentStatusLabel(status: string) {
  const labels: Record<string, string> = {
    PENDING: "Pending Deposit",
    PENDING_DEPOSIT: "Pending Deposit",
    DEPOSIT_PAID: "Deposit Paid",
    BALANCE_DUE: "Balance Due",
    PARTIALLY_PAID: "Partially Paid",
    PAID: "Fully Paid",
    FULLY_PAID: "Fully Paid",
    REFUNDED: "Refunded",
    PARTIALLY_REFUNDED: "Partially Refunded",
    FAILED: "Failed",
  };
  return labels[status] ?? status;
}

export function isDepositSatisfied(status: string) {
  return [
    "DEPOSIT_PAID",
    "BALANCE_DUE",
    "PARTIALLY_PAID",
    "PAID",
    "FULLY_PAID",
    "PARTIALLY_REFUNDED",
  ].includes(status);
}

export function isFullyPaidStatus(status: string) {
  return status === "PAID" || status === "FULLY_PAID";
}

const DELIVERED_STATUSES = new Set([
  "DELIVERED_SETUP_COMPLETED",
  "ACTIVE_ON_SITE",
  "COMPLETED",
]);

export function bookingIsDelivered(status: string) {
  return DELIVERED_STATUSES.has(status);
}

export function summarizePaymentState(input: {
  totalCents: number;
  depositCents: number;
  records: LedgerLike[];
  bookingStatus: string;
  legacyPaymentStatus?: string;
}) {
  const credits = sumSucceededCredits(input.records);
  const remainingCents = calculateRemainingCents(input.totalCents, credits.netPaidCents);
  const paymentStatus = derivePaymentStatus({
    totalCents: input.totalCents,
    depositCents: input.depositCents,
    records: input.records,
    delivered: bookingIsDelivered(input.bookingStatus),
    legacyStatus: input.legacyPaymentStatus,
  });
  return {
    ...credits,
    remainingCents,
    paymentStatus,
    fullyPaid: isFullyPaidStatus(paymentStatus) || remainingCents === 0,
  };
}

/**
 * Admin list/detail copy for money — never treat rental total as "amount paid"
 * when only a deposit (or partial) has been collected.
 */
export function describeAdminPaymentAmounts(input: {
  totalCents: number;
  depositCents: number;
  netPaidCents: number;
  remainingCents: number;
}) {
  const totalCents = Math.max(0, input.totalCents);
  const depositCents = Math.max(0, input.depositCents);
  const netPaidCents = Math.max(0, input.netPaidCents);
  const remainingCents = Math.max(0, input.remainingCents);
  return {
    totalCents,
    depositCents,
    netPaidCents,
    remainingCents,
    /** True when the customer still owes a balance after deposit/partials. */
    hasBalanceDue: remainingCents > 0,
    /** True when nothing has been collected yet. */
    unpaid: netPaidCents <= 0 && remainingCents > 0,
  };
}

/** Infer paid/remaining from booking columns when ledger rows are not loaded. */
export function inferPaymentAmountsFromBooking(input: {
  totalCents: number;
  depositCents: number;
  paymentStatus: string;
}) {
  const totalCents = Math.max(0, input.totalCents);
  const depositCents = Math.max(
    0,
    input.depositCents > 0
      ? input.depositCents
      : calculateDepositCents(totalCents, DEFAULT_DEPOSIT_PERCENT),
  );
  if (isFullyPaidStatus(input.paymentStatus) || input.paymentStatus === "REFUNDED") {
    const netPaidCents = input.paymentStatus === "REFUNDED" ? 0 : totalCents;
    return describeAdminPaymentAmounts({
      totalCents,
      depositCents,
      netPaidCents,
      remainingCents: 0,
    });
  }
  if (
    input.paymentStatus === "DEPOSIT_PAID"
    || input.paymentStatus === "BALANCE_DUE"
  ) {
    return describeAdminPaymentAmounts({
      totalCents,
      depositCents,
      netPaidCents: Math.min(depositCents, totalCents),
      remainingCents: calculateRemainingCents(totalCents, Math.min(depositCents, totalCents)),
    });
  }
  if (input.paymentStatus === "PARTIALLY_PAID" || input.paymentStatus === "PARTIALLY_REFUNDED") {
    // Without the ledger we cannot know exact partials — show deposit as a floor paid estimate
    // only when depositCents is set; otherwise treat as unknown paid with full remaining caution.
    const netPaidCents = depositCents > 0 && depositCents < totalCents ? depositCents : 0;
    return describeAdminPaymentAmounts({
      totalCents,
      depositCents,
      netPaidCents,
      remainingCents: calculateRemainingCents(totalCents, netPaidCents),
    });
  }
  // Pending / failed / unknown — nothing received yet.
  return describeAdminPaymentAmounts({
    totalCents,
    depositCents,
    netPaidCents: 0,
    remainingCents: totalCents,
  });
}
