export const META_PIXEL_ID = (process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "").trim();

export function isMetaPixelConfigured() {
  return META_PIXEL_ID.length > 0;
}

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

/** Safe client-side fbq wrapper. No-ops when the Pixel ID is unset or fbq is not ready. */
export function trackMetaEvent(event: string, params?: Record<string, unknown>) {
  if (!isMetaPixelConfigured() || typeof window === "undefined") return;
  const fbq = window.fbq;
  if (typeof fbq !== "function") return;
  if (params && Object.keys(params).length > 0) {
    fbq("track", event, params);
    return;
  }
  fbq("track", event);
}

export function trackMetaLead(params?: Record<string, unknown>) {
  trackMetaEvent("Lead", params);
}

export function trackMetaInitiateCheckout(params: { value: number; currency?: string }) {
  trackMetaEvent("InitiateCheckout", {
    value: params.value,
    currency: params.currency ?? "USD",
    content_category: "sauna_rental",
  });
}

export function trackMetaBookingSuccess(params: {
  orderId: string;
  value?: number;
  currency?: string;
}) {
  const currency = params.currency ?? "USD";
  if (typeof params.value === "number" && Number.isFinite(params.value)) {
    trackMetaEvent("Purchase", {
      value: params.value,
      currency,
      content_ids: [params.orderId],
      content_type: "product",
      order_id: params.orderId,
    });
    return;
  }
  trackMetaEvent("Schedule", {
    content_ids: [params.orderId],
    content_category: "sauna_rental",
  });
}
