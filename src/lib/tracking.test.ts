// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("ad tracking", () => {
  beforeEach(() => {
    vi.resetModules();
    sessionStorage.clear();
    document.head.innerHTML = "";
    delete window.gtag;
    delete window.fbq;
    delete window.dataLayer;
  });
  afterEach(() => vi.unstubAllEnvs());

  it("loads nothing until an ID is set", async () => {
    const { startTracking } = await import("./tracking");
    expect(startTracking()).toBe(false);
    expect(document.querySelectorAll("script")).toHaveLength(0);
  });

  it("never shares private pages or payment secrets", async () => {
    const { isTrackableUrl } = await import("./tracking");
    expect(isTrackableUrl("/", "?gclid=abc")).toBe(true);
    expect(isTrackableUrl("/admin/bookings", "")).toBe(false);
    expect(isTrackableUrl("/agreement/invite/abc123", "")).toBe(false);
    expect(isTrackableUrl("/book/confirmation", "?payment_intent_client_secret=pi_1_secret")).toBe(false);
  });

  it("counts a paid booking once", async () => {
    vi.stubEnv("NEXT_PUBLIC_META_PIXEL_ID", "1234567890");
    const { trackBooking } = await import("./tracking");
    trackBooking("EMB-1", 72000);
    trackBooking("EMB-1", 72000);
    const purchases = window.fbq!.queue.filter((call) => call[1] === "Purchase");
    expect(purchases).toEqual([["track", "Purchase", { value: 720, currency: "USD" }, { eventID: "EMB-1" }]]);
  });
});
