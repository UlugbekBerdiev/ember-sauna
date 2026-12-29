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
    delete window.emberStartTagManager;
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

  it("hands Google events to Tag Manager once, in its data layer format", async () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_TAG_ID", "AW-123456789");
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_ADS_BOOKING_LABEL", "booking-label");
    // As set up by the Tag Manager script in the page <head>.
    window.dataLayer = [];
    window.emberStartTagManager = () => true;
    const { trackBooking, trackBookingStarted, trackContact, trackLead } = await import("./tracking");
    trackBookingStarted(72000);
    trackBooking("EMB-2", 72000);
    trackBooking("EMB-2", 72000);
    trackContact("call");
    trackLead();
    expect(window.dataLayer).toEqual([
      { ecommerce: null },
      { event: "begin_checkout", ecommerce: { value: 720, currency: "USD" } },
      { ecommerce: null },
      { event: "purchase", ecommerce: { transaction_id: "EMB-2", value: 720, currency: "USD" } },
      { event: "contact", method: "call" },
      { event: "generate_lead" },
    ]);
    // Google tags live in the Tag Manager container, so the Google tag is not loaded as well.
    expect(document.querySelectorAll("script")).toHaveLength(0);
    expect(window.gtag).toBeUndefined();
  });

  it("sends nothing to Tag Manager on pages it may not see", async () => {
    window.dataLayer = [];
    window.emberStartTagManager = () => false;
    const { trackContact } = await import("./tracking");
    trackContact("text");
    expect(window.dataLayer).toEqual([]);
  });
});
