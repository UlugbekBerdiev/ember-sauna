/**
 * Ad measurement with Google Tag Manager, the Google tag and the Meta Pixel.
 *
 * Tag Manager starts from the page <head> on the live site (see src/lib/tag-manager.ts).
 * The Google tag and the Meta Pixel are off unless an ID is set when the site is built (see .env.example).
 * Nothing here sends names, emails, phone numbers or addresses.
 */
type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: Fbq;
    _fbq?: Fbq;
    /** Set by the Tag Manager script in the page <head>: starts Tag Manager if this page allows it. */
    emberStartTagManager?: () => boolean;
  }
}

const TOTAL_KEY = "ember-booking-total";

function settings() {
  const google = process.env.NEXT_PUBLIC_GOOGLE_TAG_ID?.trim() ?? "";
  const meta = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? "";
  return {
    google: /^(AW|G|GT)-[A-Z0-9-]+$/i.test(google) ? google : "",
    meta: /^\d{5,20}$/.test(meta) ? meta : "",
    labels: {
      booking: process.env.NEXT_PUBLIC_GOOGLE_ADS_BOOKING_LABEL?.trim() ?? "",
      call: process.env.NEXT_PUBLIC_GOOGLE_ADS_CALL_LABEL?.trim() ?? "",
      lead: process.env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL?.trim() ?? "",
    },
  };
}

/** Private pages, and addresses carrying payment secrets or tokens, are never shared. */
export const PRIVATE_PATH = /^\/(admin|agreement\/invite)(\/|$)/;
export const SECRET_QUERY = /client_secret|token=/i;

export function isTrackableUrl(pathname: string, search: string) {
  return !PRIVATE_PATH.test(pathname) && !SECRET_QUERY.test(search);
}

/** True when Tag Manager runs on this page; starts it if it was held back until now. */
function tagManagerRunning() {
  return window.emberStartTagManager?.() === true;
}

function addScript(src: string) {
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

let started = false;

/** Loads the ad tags once. Returns false when nothing may be sent from this page. */
export function startTracking() {
  if (typeof window === "undefined") return false;
  const { google, meta } = settings();
  const tagManager = tagManagerRunning();
  if (!google && !meta && !tagManager) return false;
  // Visitors whose browser asks not to be tracked for ads are left alone.
  // (Tag Manager checks this, and the page address, itself before it starts.)
  if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return false;
  if (!isTrackableUrl(window.location.pathname, window.location.search)) return false;
  if (started) return true;
  started = true;

  // With Tag Manager, Google tags are set up inside its container, so the Google tag is not loaded as well.
  if (google && !tagManager) {
    window.dataLayer = window.dataLayer ?? [];
    window.gtag = function gtag() {
      // The Google tag expects the arguments object itself, not an array.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", google);
    addScript(`https://www.googletagmanager.com/gtag/js?id=${google}`);
  }

  if (meta) {
    const fbq = ((...args: unknown[]) => {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    }) as Fbq;
    fbq.queue = [];
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    window.fbq = fbq;
    window._fbq = fbq;
    // No automatic collection of button text or form fields.
    fbq("set", "autoConfig", false, meta);
    fbq("init", meta);
    fbq("track", "PageView");
    addScript("https://connect.facebook.net/en_US/fbevents.js");
  }
  return true;
}

/** Sends a Google event: to Tag Manager's data layer when Tag Manager runs, otherwise to the Google tag. */
function googleEvent(name: string, params: Record<string, unknown> = {}) {
  if (tagManagerRunning()) window.dataLayer?.push({ event: name, ...params });
  else window.gtag?.("event", name, params);
}

/** Booking value events. Tag Manager gets them in Google's ecommerce data layer format. */
function googleEcommerceEvent(name: string, details: Record<string, unknown>) {
  if (tagManagerRunning()) {
    // Clears the previous ecommerce object so no value carries over into this event.
    window.dataLayer?.push({ ecommerce: null });
    window.dataLayer?.push({ event: name, ecommerce: details });
  } else {
    window.gtag?.("event", name, details);
  }
}

/** Google Ads conversions sent with the Google tag. With Tag Manager they are set up in its container instead. */
function adsConversion(label: string, details: Record<string, unknown> = {}) {
  const { google } = settings();
  if (label && google.startsWith("AW-") && !tagManagerRunning()) {
    window.gtag?.("event", "conversion", { send_to: `${google}/${label}`, ...details });
  }
}

export function trackBookingStarted(totalCents: number) {
  if (!startTracking()) return;
  const details = { value: totalCents / 100, currency: "USD" };
  googleEcommerceEvent("begin_checkout", details);
  window.fbq?.("track", "InitiateCheckout", details);
}

/** A paid booking that was saved. The value is the full rental total, not the deposit. */
export function trackBooking(reference: string, totalCents: number) {
  if (!reference || !(totalCents > 0) || !startTracking()) return;
  try {
    const key = `ember-tracked-${reference}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // Storage can be unavailable; the reference still lets the ad tools drop repeats.
  }
  const details = { value: totalCents / 100, currency: "USD" };
  googleEcommerceEvent("purchase", { transaction_id: reference, ...details });
  adsConversion(settings().labels.booking, { transaction_id: reference, ...details });
  window.fbq?.("track", "Purchase", details, { eventID: reference });
}

export function trackContact(method: "call" | "text") {
  if (!startTracking()) return;
  googleEvent("contact", { method });
  adsConversion(settings().labels.call);
  window.fbq?.("track", "Contact");
}

export function trackLead() {
  if (!startTracking()) return;
  googleEvent("generate_lead");
  adsConversion(settings().labels.lead);
  window.fbq?.("track", "Lead");
}

/** Keeps the total across a payment method that leaves the site and comes back. */
export function rememberBookingTotal(totalCents: number) {
  try {
    sessionStorage.setItem(TOTAL_KEY, String(totalCents));
  } catch {
    // Without storage, a redirected payment is simply not counted.
  }
}

export function rememberedBookingTotal() {
  try {
    return Number(sessionStorage.getItem(TOTAL_KEY)) || 0;
  } catch {
    return 0;
  }
}
