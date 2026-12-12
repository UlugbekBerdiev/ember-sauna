import "server-only";

import Stripe from "stripe";
import { PromoError } from "@/lib/promo";
import { getAppPaymentSettings, type PaymentModeValue } from "@/lib/payment-settings";

function clean(value: string | undefined) {
  return (value ?? "").trim().replace(/^['"]|['"]$/g, "");
}

function pickSecret(mode: PaymentModeValue) {
  const named =
    mode === "live"
      ? clean(process.env.STRIPE_SECRET_KEY_LIVE)
      : clean(process.env.STRIPE_SECRET_KEY_TEST);
  const legacy = clean(process.env.STRIPE_SECRET_KEY);
  const key = named || legacy;
  if (!key) {
    throw new PromoError("stripe", "Card payment is not configured.");
  }
  const expected = mode === "live" ? /^(sk|rk)_live_/ : /^(sk|rk)_test_/;
  if (!expected.test(key)) {
    throw new PromoError(
      "stripe",
      mode === "live"
        ? "PAYMENT_MODE is live but no live Stripe secret key is configured."
        : "TEST MODE requires a Stripe test secret key (sk_test_… / rk_test_…).",
    );
  }
  // Never allow a live key while mode is test (or the reverse) via the legacy fallback.
  if (mode === "test" && /^(sk|rk)_live_/.test(key)) {
    throw new PromoError("stripe", "Refusing to use a live Stripe key while PAYMENT_MODE is test.");
  }
  if (mode === "live" && /^(sk|rk)_test_/.test(key)) {
    throw new PromoError("stripe", "Refusing to use a test Stripe key while PAYMENT_MODE is live.");
  }
  return key;
}

function pickWebhookSecret(mode: PaymentModeValue) {
  const named =
    mode === "live"
      ? clean(process.env.STRIPE_WEBHOOK_SECRET_LIVE)
      : clean(process.env.STRIPE_WEBHOOK_SECRET_TEST);
  return named || clean(process.env.STRIPE_WEBHOOK_SECRET);
}

export function getPublishableKeyForMode(mode: PaymentModeValue) {
  const named =
    mode === "live"
      ? clean(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_LIVE)
      : clean(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_TEST);
  const legacy = clean(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
  const key = named || legacy;
  const expected = mode === "live" ? /^pk_live_/ : /^pk_test_/;
  if (!key || !expected.test(key)) return "";
  return key;
}

export async function getPaymentMode(): Promise<PaymentModeValue> {
  try {
    const settings = await getAppPaymentSettings();
    return settings.paymentMode;
  } catch {
    const envMode = clean(process.env.PAYMENT_MODE).toLowerCase();
    return envMode === "live" ? "live" : "test";
  }
}

export async function getStripe() {
  const mode = await getPaymentMode();
  return new Stripe(pickSecret(mode));
}

export async function getStripeWebhookSecret() {
  const mode = await getPaymentMode();
  return pickWebhookSecret(mode);
}

export async function readSucceededCharge(paymentIntentId: string) {
  if (!/^pi_[A-Za-z0-9_]+$/.test(paymentIntentId)) {
    throw new PromoError("invalid", "This payment could not be confirmed.");
  }
  const stripe = await getStripe();
  const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
  if (intent.status !== "succeeded") {
    throw new PromoError("stripe", "The card payment has not been completed.");
  }
  const charged = intent.amount_received > 0 ? intent.amount_received : intent.amount;
  return { id: intent.id, chargedCents: charged, metadata: intent.metadata ?? {} };
}

/** Terminal Tap to Pay is not wired in the web app (v1 is out-of-band + manual Fully Paid). */
export async function createTerminalConnectionToken(): Promise<never> {
  throw new PromoError(
    "terminal",
    "Tap to Pay is out-of-band in v1. Collect on the phone outside this app, then use Mark Fully Paid (Tap to Pay) in admin — or Record Cash / Send Link.",
  );
}
