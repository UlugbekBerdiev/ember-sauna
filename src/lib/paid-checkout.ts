import "server-only";

import { Resend } from "resend";
import { sendTwilioSms } from "@/lib/booking-alert";
import { resolveFromEmail, resolveOwnerNotifyEmail } from "@/lib/booking-email";
import { finalizeOrRefund, type PaidOutcome, type RescueDeps } from "@/lib/paid-checkout-rescue";
import { finalizePaidCheckout, readCheckoutDraft } from "@/lib/promo";
import { getStripe } from "@/lib/stripe-server";

async function refundPayment(paymentIntentId: string) {
  const stripe = await getStripe();
  const existing = await stripe.refunds.list({ payment_intent: paymentIntentId, limit: 1 });
  if (existing.data.length > 0) return false;
  try {
    await stripe.refunds.create(
      {
        payment_intent: paymentIntentId,
        reason: "requested_by_customer",
        metadata: { reason: "booking_unavailable_after_payment" },
      },
      { idempotencyKey: `ember-auto-refund-${paymentIntentId}` },
    );
    return true;
  } catch (error) {
    if ((error as { code?: string } | null)?.code === "charge_already_refunded") return false;
    throw error;
  }
}

async function sendEmail(to: string | null, subject: string, text: string, key: string) {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const from = resolveFromEmail();
  if (!apiKey || !from || !to) return;
  await new Resend(apiKey).emails.send({ from, to, subject, text }, { idempotencyKey: key.slice(0, 256) });
}

const defaultDeps: RescueDeps = {
  finalize: (paymentIntentId, chargedCents) => finalizePaidCheckout(paymentIntentId, chargedCents),
  readDraft: async (paymentIntentId) => {
    const draft = await readCheckoutDraft(paymentIntentId);
    if (!draft) return null;
    const p = draft.payload;
    return {
      email: String(p.email ?? "").trim().toLowerCase(),
      firstName: String(p.firstName ?? ""),
      lastName: String(p.lastName ?? ""),
      phone: String(p.phone ?? ""),
      dates: Array.isArray(p.dates) ? p.dates : [],
    };
  },
  refund: refundPayment,
  alertOwner: async (message) => {
    await sendTwilioSms({ to: process.env.BOOKING_ALERT_PHONE ?? "", body: message });
    await sendEmail(resolveOwnerNotifyEmail(), "Ember: card payment needs attention", message, `ember-owner-${message.slice(0, 80)}`);
  },
  notifyRefunded: async ({ paymentIntentId, chargedCents, draft }) => {
    const amount = `$${(chargedCents / 100).toFixed(2)}`;
    await sendEmail(
      draft.email || null,
      "Your Ember Sauna deposit was refunded",
      [
        `Hi ${draft.firstName || "there"},`,
        "",
        `Sorry about that: the dates you picked (${draft.dates.join(", ")}) were booked by someone else just as your payment went through, so we could not reserve them.`,
        `Your ${amount} deposit has been refunded in full to your card. It can take 5 to 10 business days to show on your statement.`,
        "",
        "You are welcome to choose new dates at mobilesaunarent.com/book, or call us at (443) 537-0266 and we will help.",
        "",
        "Ember Sauna Co.",
      ].join("\n"),
      `ember-refund-customer-${paymentIntentId}`,
    );
    const note = `Ember: auto-refunded ${amount} (${paymentIntentId}) for ${draft.firstName} ${draft.lastName}, ${draft.phone}. Their dates were taken while they paid: ${draft.dates.join(", ")}.`;
    await sendTwilioSms({ to: process.env.BOOKING_ALERT_PHONE ?? "", body: note });
    await sendEmail(resolveOwnerNotifyEmail(), "Ember: deposit auto-refunded", note, `ember-refund-owner-${paymentIntentId}`);
  },
};

/** Save the booking for a charged card, or refund it automatically when the booking cannot be saved. */
export async function finalizePaidCheckoutSafely(paymentIntentId: string, chargedCents: number): Promise<PaidOutcome> {
  return finalizeOrRefund(paymentIntentId, chargedCents, defaultDeps);
}
