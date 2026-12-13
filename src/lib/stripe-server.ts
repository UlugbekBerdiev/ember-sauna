import "server-only";

import Stripe from "stripe";
import { PromoError } from "@/lib/promo";
import { getAppPaymentSettings, type PaymentModeValue } from "@/lib/payment-settings";
import { resolvePublishableKey } from "@/lib/stripe-publishable-key";
import {
  describeSecretKeyConfig,
  resolveSecretKey,
} from "@/lib/stripe-secret-key";

function clean(value: string | undefined) {
  return (value ?? "").trim().replace(/^['"]|['"]$/g, "");
}

/** Bracket access — same pattern as publishable keys (#77) for Vercel runtime env. */
function readSecretEnv() {
  return {
    STRIPE_SECRET_KEY_TEST: process.env["STRIPE_SECRET_KEY_TEST"],
    STRIPE_SECRET_KEY_LIVE: process.env["STRIPE_SECRET_KEY_LIVE"],
    STRIPE_SECRET_KEY: process.env["STRIPE_SECRET_KEY"],
  };
}

function pickSecret(mode: PaymentModeValue) {
  const resolved = resolveSecretKey(mode, readSecretEnv());
  if ("error" in resolved) {
    throw new PromoError("stripe", resolved.error);
  }
  return resolved.key;
}

function pickWebhookSecret(mode: PaymentModeValue) {
  // Static bracket reads — do not use process.env[dynamicName].
  const named =
    mode === "live"
      ? clean(process.env["STRIPE_WEBHOOK_SECRET_LIVE"])
      : clean(process.env["STRIPE_WEBHOOK_SECRET_TEST"]);
  return named || clean(process.env["STRIPE_WEBHOOK_SECRET"]);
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

/** Non-secret flags so Production misconfig is visible without leaking key material. */
export function getStripeSecretDiagnostics() {
  return describeSecretKeyConfig(readSecretEnv());
}

export async function getPaymentMode(): Promise<PaymentModeValue> {
  try {
    const settings = await getAppPaymentSettings();
    return settings.paymentMode;
  } catch {
    const envMode = clean(process.env["PAYMENT_MODE"]).toLowerCase();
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
