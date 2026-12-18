/** Resolve Stripe secret keys with static env reads (Vercel runtime-safe). */

export type PaymentModeValue = "test" | "live";

function clean(value: string | undefined) {
  return (value ?? "").trim().replace(/^['"]|['"]$/g, "");
}

export type StripeSecretEnv = {
  STRIPE_SECRET_KEY_TEST?: string;
  STRIPE_SECRET_KEY_LIVE?: string;
  STRIPE_SECRET_KEY?: string;
};

/**
 * Prefer mode-specific STRIPE_SECRET_KEY_TEST / STRIPE_SECRET_KEY_LIVE.
 * Legacy STRIPE_SECRET_KEY is only used when it matches the active mode prefix.
 */
export function resolveSecretKey(
  mode: PaymentModeValue,
  env: StripeSecretEnv,
): { key: string } | { error: string } {
  const named = clean(
    mode === "live" ? env.STRIPE_SECRET_KEY_LIVE : env.STRIPE_SECRET_KEY_TEST,
  );
  const legacy = clean(env.STRIPE_SECRET_KEY);
  const expected = mode === "live" ? /^(sk|rk)_live_/ : /^(sk|rk)_test_/;
  const modeLabel = mode === "live" ? "live" : "test";
  const namedVar =
    mode === "live" ? "STRIPE_SECRET_KEY_LIVE" : "STRIPE_SECRET_KEY_TEST";
  const expectedPrefix = mode === "live" ? "sk_live_… / rk_live_…" : "sk_test_… / rk_test_…";

  if (named) {
    if (expected.test(named)) return { key: named };
    if (mode === "live" && /^(sk|rk)_test_/.test(named)) {
      return {
        error:
          `${namedVar} is set to a test secret key. Replace it with a live secret (${expectedPrefix}) on Vercel Production, then redeploy.`,
      };
    }
    if (mode === "test" && /^(sk|rk)_live_/.test(named)) {
      return {
        error:
          `${namedVar} is set to a live secret key while mode is test. Use a test secret (${expectedPrefix}).`,
      };
    }
    return {
      error:
        `${namedVar} is set but is not a valid ${modeLabel} Stripe secret (${expectedPrefix}). Check for typos, quotes, or pasting the publishable pk_ key by mistake.`,
    };
  }

  if (legacy) {
    if (expected.test(legacy)) return { key: legacy };
    if (mode === "live" && /^(sk|rk)_test_/.test(legacy)) {
      return {
        error:
          `Mode is live but ${namedVar} is missing/empty, and legacy STRIPE_SECRET_KEY is a test key (sk_test_/rk_test_). Set ${namedVar}=sk_live_… (Production env), remove or keep STRIPE_SECRET_KEY only as a matching live fallback, then redeploy.`,
      };
    }
    if (mode === "test" && /^(sk|rk)_live_/.test(legacy)) {
      return {
        error:
          `Mode is test but legacy STRIPE_SECRET_KEY is a live key. Set ${namedVar}=sk_test_… or clear the live legacy key.`,
      };
    }
    return {
      error:
        `Legacy STRIPE_SECRET_KEY is set but is not a valid ${modeLabel} secret (${expectedPrefix}). Prefer ${namedVar}.`,
    };
  }

  return {
    error:
      mode === "live"
        ? `Live mode needs ${namedVar} (${expectedPrefix}) on Vercel Production. It is missing or empty.`
        : `TEST MODE needs ${namedVar} (${expectedPrefix}). It is missing or empty.`,
  };
}

/** Safe diagnostics for admin/config — never returns key material. */
export function describeSecretKeyConfig(env: StripeSecretEnv) {
  const testNamed = clean(env.STRIPE_SECRET_KEY_TEST);
  const liveNamed = clean(env.STRIPE_SECRET_KEY_LIVE);
  const legacy = clean(env.STRIPE_SECRET_KEY);
  return {
    stripeSecretKeyTestSet: Boolean(testNamed),
    stripeSecretKeyLiveSet: Boolean(liveNamed),
    stripeSecretKeyLegacySet: Boolean(legacy),
    stripeSecretKeyTestLooksTest: /^(sk|rk)_test_/.test(testNamed),
    stripeSecretKeyLiveLooksLive: /^(sk|rk)_live_/.test(liveNamed),
    stripeSecretKeyLegacyLooksLive: /^(sk|rk)_live_/.test(legacy),
    stripeSecretKeyLegacyLooksTest: /^(sk|rk)_test_/.test(legacy),
  };
}
