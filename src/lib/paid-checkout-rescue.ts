/**
 * What to do when a card has been charged but the booking could not be saved.
 * Pure logic with injected dependencies so it can be tested without Stripe or a database.
 */

export type PaidFailureKind = "refund" | "alert" | "retry";

/** Dates taken, or the promo code was used or expired while the customer was paying. */
const REFUND_CODES = new Set(["dates", "used", "expired"]);
/** Needs a person: amounts do not match, agreement missing, no saved checkout, and so on. */
const ALERT_CODES = new Set(["balance", "agreement", "missing", "invalid", "details"]);

export function classifyPaidFailure(error: unknown): PaidFailureKind {
  const code = error instanceof Error ? (error as { code?: unknown }).code : undefined;
  if (typeof code === "string") {
    if (REFUND_CODES.has(code)) return "refund";
    if (ALERT_CODES.has(code)) return "alert";
  }
  return "retry";
}

export function refundedMessage(code: string) {
  const reason = code === "dates"
    ? "Those dates were booked by someone else while you were paying."
    : "That promo code was used or expired while you were paying.";
  return `${reason} Your card was refunded automatically. It can take 5 to 10 business days to show on your statement. Please choose your dates again.`;
}

export type RescueDraft = {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  dates: string[];
};

export type RescueDeps = {
  finalize: (paymentIntentId: string, chargedCents: number) => Promise<{ reference: string }>;
  readDraft: (paymentIntentId: string) => Promise<RescueDraft | null>;
  /** Returns true when this call created the refund, false when one already existed. */
  refund: (paymentIntentId: string) => Promise<boolean>;
  notifyRefunded: (input: { paymentIntentId: string; chargedCents: number; draft: RescueDraft; code: string }) => Promise<void>;
  alertOwner: (message: string) => Promise<void>;
};

export type PaidOutcome =
  | { status: "booked"; reference: string }
  | { status: "refunded"; code: string; message: string };

export async function finalizeOrRefund(paymentIntentId: string, chargedCents: number, deps: RescueDeps): Promise<PaidOutcome> {
  try {
    const booking = await deps.finalize(paymentIntentId, chargedCents);
    return { status: "booked", reference: booking.reference };
  } catch (error) {
    const kind = classifyPaidFailure(error);
    const code = String((error as { code?: unknown } | null)?.code ?? "");

    if (kind === "retry") {
      console.error(`[paid-checkout] ${paymentIntentId} charged but booking not saved (will retry)`, error);
      throw error;
    }

    if (kind === "alert") {
      console.error(`[paid-checkout] ${paymentIntentId} needs attention: ${code}`, error);
      await safely(() => deps.alertOwner(
        `Ember: card payment ${paymentIntentId} ($${(chargedCents / 100).toFixed(2)}) was charged but no booking was saved (${code}). Check Stripe and refund or book it by hand.`,
      ));
      throw error;
    }

    // The card is charged and the booking cannot be saved: refund it automatically.
    const draft = await deps.readDraft(paymentIntentId);
    if (!draft) {
      // Not one of our website checkouts, so never refund it automatically.
      console.error(`[paid-checkout] ${paymentIntentId} has no saved checkout; not refunding`, error);
      await safely(() => deps.alertOwner(
        `Ember: card payment ${paymentIntentId} ($${(chargedCents / 100).toFixed(2)}) has no saved checkout and no booking. Check Stripe.`,
      ));
      throw error;
    }

    let created: boolean;
    try {
      created = await deps.refund(paymentIntentId);
    } catch (refundError) {
      console.error(`[paid-checkout] automatic refund failed for ${paymentIntentId}`, refundError);
      await safely(() => deps.alertOwner(
        `Ember: REFUND FAILED. Card payment ${paymentIntentId} ($${(chargedCents / 100).toFixed(2)}) was charged for ${draft.firstName} ${draft.lastName} (${draft.phone}) but dates are no longer available. Refund it in Stripe now.`,
      ));
      throw refundError;
    }

    if (created) {
      await safely(() => deps.notifyRefunded({ paymentIntentId, chargedCents, draft, code }));
    }
    return { status: "refunded", code, message: refundedMessage(code) };
  }
}

async function safely(run: () => Promise<void>) {
  try {
    await run();
  } catch (error) {
    console.error("[paid-checkout] notification failed", error);
  }
}
