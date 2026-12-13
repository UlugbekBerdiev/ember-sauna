/** Resolve Stripe publishable keys without relying on NEXT_PUBLIC build-time inlining. */

export type PaymentModeValue = "test" | "live";

function clean(value: string | undefined) {
  return (value ?? "").trim().replace(/^['"]|['"]$/g, "");
}

/**
 * Prefer server-only STRIPE_PUBLISHABLE_KEY_* (runtime on Vercel).
 * Fall back to NEXT_PUBLIC_* names for compatibility.
 * Values must match the active mode prefix (pk_test_ / pk_live_).
 */
export function resolvePublishableKey(
  mode: PaymentModeValue,
  env: Record<string, string | undefined> = process.env,
) {
  const candidates =
    mode === "live"
      ? [
          env.STRIPE_PUBLISHABLE_KEY_LIVE,
          env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_LIVE,
          env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
        ]
      : [
          env.STRIPE_PUBLISHABLE_KEY_TEST,
          env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_TEST,
          env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
        ];

  const expected = mode === "live" ? /^pk_live_/ : /^pk_test_/;
  for (const candidate of candidates) {
    const key = clean(candidate);
    if (key && expected.test(key)) return key;
  }
  return "";
}
