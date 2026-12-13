import { describe, expect, it } from "vitest";
import { describeSecretKeyConfig, resolveSecretKey } from "@/lib/stripe-secret-key";

describe("resolveSecretKey", () => {
  it("uses STRIPE_SECRET_KEY_LIVE when mode is live", () => {
    const result = resolveSecretKey("live", {
      STRIPE_SECRET_KEY_LIVE: "sk_live_abc",
      STRIPE_SECRET_KEY: "sk_test_legacy",
    });
    expect(result).toEqual({ key: "sk_live_abc" });
  });

  it("explains live mode + missing LIVE + legacy test key (Production misconfig)", () => {
    const result = resolveSecretKey("live", {
      STRIPE_SECRET_KEY_LIVE: "",
      STRIPE_SECRET_KEY: "sk_test_legacy",
    });
    expect("error" in result).toBe(true);
    if ("error" in result) {
      expect(result.error).toContain("STRIPE_SECRET_KEY_LIVE");
      expect(result.error).toContain("sk_test_");
    }
  });

  it("rejects live mode when LIVE var holds a test secret", () => {
    const result = resolveSecretKey("live", {
      STRIPE_SECRET_KEY_LIVE: "sk_test_wrong",
    });
    expect("error" in result).toBe(true);
    if ("error" in result) {
      expect(result.error).toContain("test secret key");
    }
  });

  it("uses STRIPE_SECRET_KEY_TEST in test mode", () => {
    const result = resolveSecretKey("test", {
      STRIPE_SECRET_KEY_TEST: "sk_test_abc",
    });
    expect(result).toEqual({ key: "sk_test_abc" });
  });
});

describe("describeSecretKeyConfig", () => {
  it("reports which secret env slots are set without revealing values", () => {
    expect(
      describeSecretKeyConfig({
        STRIPE_SECRET_KEY_LIVE: "sk_live_x",
        STRIPE_SECRET_KEY: "sk_test_y",
      }),
    ).toMatchObject({
      stripeSecretKeyLiveSet: true,
      stripeSecretKeyLiveLooksLive: true,
      stripeSecretKeyLegacySet: true,
      stripeSecretKeyLegacyLooksTest: true,
      stripeSecretKeyTestSet: false,
    });
  });
});
