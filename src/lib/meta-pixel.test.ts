// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("meta-pixel helpers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.resetModules();
  });

  it("reports unconfigured when NEXT_PUBLIC_META_PIXEL_ID is unset", async () => {
    vi.stubEnv("NEXT_PUBLIC_META_PIXEL_ID", "");
    const { isMetaPixelConfigured, META_PIXEL_ID } = await import("./meta-pixel");
    expect(META_PIXEL_ID).toBe("");
    expect(isMetaPixelConfigured()).toBe(false);
  });

  it("no-ops track helpers when the pixel is unset", async () => {
    vi.stubEnv("NEXT_PUBLIC_META_PIXEL_ID", "");
    const fbq = vi.fn();
    vi.stubGlobal("fbq", fbq);
    window.fbq = fbq;

    const { trackMetaEvent, trackMetaLead, trackMetaBookingSuccess } = await import("./meta-pixel");
    trackMetaEvent("PageView");
    trackMetaLead();
    trackMetaBookingSuccess({ orderId: "ES-1", value: 100 });
    expect(fbq).not.toHaveBeenCalled();
  });

  it("fires Purchase when value is known and Schedule otherwise", async () => {
    vi.stubEnv("NEXT_PUBLIC_META_PIXEL_ID", "1234567890");
    const fbq = vi.fn();
    window.fbq = fbq;

    const { trackMetaBookingSuccess, trackMetaInitiateCheckout, trackMetaLead } =
      await import("./meta-pixel");

    trackMetaLead({ content_name: "booking_details" });
    trackMetaInitiateCheckout({ value: 249 });
    trackMetaBookingSuccess({ orderId: "ES-42", value: 249 });
    trackMetaBookingSuccess({ orderId: "ES-43" });

    expect(fbq).toHaveBeenNthCalledWith(1, "track", "Lead", { content_name: "booking_details" });
    expect(fbq).toHaveBeenNthCalledWith(2, "track", "InitiateCheckout", {
      value: 249,
      currency: "USD",
      content_category: "sauna_rental",
    });
    expect(fbq).toHaveBeenNthCalledWith(3, "track", "Purchase", {
      value: 249,
      currency: "USD",
      content_ids: ["ES-42"],
      content_type: "product",
      order_id: "ES-42",
    });
    expect(fbq).toHaveBeenNthCalledWith(4, "track", "Schedule", {
      content_ids: ["ES-43"],
      content_category: "sauna_rental",
    });
  });
});
