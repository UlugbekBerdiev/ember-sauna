import "server-only";

import Stripe from "stripe";
import { PromoError } from "@/lib/promo";
import { getAppPaymentSettings, type PaymentModeValue } from "@/lib/payment-settings";
import { resolvePublishableKey } from "@/lib/stripe-publishable-key";

function clean(value: string | undefined) {
  return (value ?? "").trim().replace(/^['"]|['"]$/g, "");
}

/** Bracket access avoids Next.js build-time inlining of empty NEXT_PUBLIC_* literals. */
function envGet(name: string) {
  return clean(process.env[name]);
}

function pickSecret(mode: PaymentModeValue) {
  const named =
    mode === "live"
      ? envGet("STRIPE_SECRET_KEY_LIVE")
      : envGet("STRIPE_SECRET_KEY_TEST");
  const legacy = envGet("STRIPE_SECRET_KEY");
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
      ? envGet("STRIPE_WEBHOOK_SECRET_LIVE")
      : envGet("STRIPE_WEBHOOK_SECRET_TEST");
  return named || envGet("STRIPE_WEBHOOK_SECRET");
}

export function getPublishableKeyForMode(mode: PaymentModeValue) {
  // Read via bracket access + prefer non-NEXT_PUBLIC names so Vercel runtime
  // env is used (NEXT_PUBLIC_* can be baked empty at build if missing then).
  return resolvePublishableKey(mode, {
    STRIPE_PUBLISHABLE_KEY_TEST: process.env["STRIPE_PUBLISHABLE_KEY_TEST"],
    STRIPE_PUBLISHABLE_KEY_LIVE: process.env["STRIPE_PUBLISHABLE_KEY_LIVE"],
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_TEST: process.env["NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_TEST"],
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_LIVE: process.env["NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_LIVE"],
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: process.env["NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"],
  });
}

export async function getPaymentMode(): Promise<PaymentModeValue> {
  try {
    const settings = await getAppPaymentSettings();
    return settings.paymentMode;
  } catch {
    const envMode = envGet("PAYMENT_MODE").toLowerCase();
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
