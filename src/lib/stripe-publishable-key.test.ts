import { describe, expect, it } from "vitest";
import { resolvePublishableKey } from "./stripe-publishable-key";

describe("resolvePublishableKey", () => {
  it("prefers server-only STRIPE_PUBLISHABLE_KEY_TEST in test mode", () => {
    expect(
      resolvePublishableKey("test", {
        STRIPE_PUBLISHABLE_KEY_TEST: "pk_test_server",
        NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_TEST: "pk_test_public",
      }),
    ).toBe("pk_test_server");
  });

  it("falls back to NEXT_PUBLIC test key", () => {
    expect(
      resolvePublishableKey("test", {
        NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_TEST: "pk_test_public",
      }),
    ).toBe("pk_test_public");
  });

  it("rejects live publishable keys while mode is test", () => {
    expect(
      resolvePublishableKey("test", {
        NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "pk_live_legacy",
        STRIPE_PUBLISHABLE_KEY_TEST: "",
      }),
    ).toBe("");
  });

  it("accepts live keys only in live mode", () => {
    expect(
      resolvePublishableKey("live", {
        STRIPE_PUBLISHABLE_KEY_LIVE: "pk_live_server",
        NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_TEST: "pk_test_public",
      }),
    ).toBe("pk_live_server");
  });
});
