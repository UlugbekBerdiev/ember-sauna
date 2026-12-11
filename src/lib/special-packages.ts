import { formatCurrency } from "@/lib/pricing";
import { PUBLIC_PHONE, PUBLIC_SMS } from "@/lib/site-contact";

/** Subject line for special-package booking request emails (Contact form / mailto). */
export const SPECIAL_PACKAGE_EMAIL_SUBJECT = "Special Sauna Rental Booking Request";

export const SPECIAL_PACKAGE_INSTRUCTIONS =
  "Interested in one of our special sauna packages? Contact us with your preferred date, rental duration, and delivery ZIP code. We will check availability, confirm the details, and send you an invoice. Your reservation is confirmed once payment is received and your booking is added to our calendar.";

export type PackageRate = {
  label: string;
  /** Amount in cents for easy updates; display via formatCurrency. */
  amountCents: number;
  /** Optional free-text price when a range or non-fixed amount applies. */
  displayOverride?: string;
};

export type SpecialPackage = {
  id: string;
  title: string;
  blurb: string;
  rates: PackageRate[];
  notes: string[];
  /** Emphasize confirmation / no auto-booking. */
  prominentNote?: string;
};

/**
 * Special packages & events — request-only (no online checkout).
 * Update amounts here; Pricing page reads from this config.
 */
export const SPECIAL_PACKAGES: SpecialPackage[] = [
  {
    id: "private-sessions",
    title: "Private Sauna Sessions",
    blurb: "Birthdays, couples, families, and small gatherings.",
    rates: [
      { label: "3 hours", amountCents: 24900 },
      { label: "4 hours", amountCents: 29900 },
      { label: "5 hours", amountCents: 34900 },
    ],
    notes: [
      "Event arrangements, delivery location, setup, and availability must be confirmed before booking.",
    ],
  },
  {
    id: "self-pickup",
    title: "Self-Pickup Rental",
    blurb: "Pick up the trailer yourself when delivery is not the right fit.",
    rates: [
      { label: "3 hours", amountCents: 17900 },
      { label: "24 hours", amountCents: 24900 },
      { label: "Weekend", amountCents: 39900 },
      { label: "7-day", amountCents: 79900 },
    ],
    notes: [],
    prominentNote:
      "Advance approval required. We must verify towing capacity, hitch, trailer connection, license, and insurance before any rental. No automatic booking.",
  },
];

export const SPECIAL_ADD_ONS: PackageRate[] = [
  { label: "Comfort kit", amountCents: 2500 },
  { label: "Extra firewood", amountCents: 2500 },
  { label: "Premium experience", amountCents: 4900 },
  {
    label: "Attendant",
    amountCents: 7500,
    displayOverride: "$75–$100/hr (availability)",
  },
];

export function formatPackageRate(rate: PackageRate) {
  return rate.displayOverride ?? formatCurrency(rate.amountCents);
}

/**
 * Home / marketing “From” prices so holiday rates can flex without republishing a floor.
 * Strips trailing “(availability)” from range overrides for compact display.
 */
export function formatPackageRateFromParts(rate: PackageRate) {
  if (rate.displayOverride) {
    const cleaned = rate.displayOverride
      .replace(/\s*\(availability\)\s*$/i, "")
      .replace(/^from\s+/i, "")
      .trim();
    return { prefix: "From", amount: cleaned };
  }
  return { prefix: "From", amount: formatCurrency(rate.amountCents) };
}

export function formatPackageRateFrom(rate: PackageRate) {
  const { prefix, amount } = formatPackageRateFromParts(rate);
  return `${prefix} ${amount}`;
}

/** Short request-only notes for the compact home pricing band. */
export const HOME_PACKAGE_NOTES: Readonly<Record<string, string>> = {
  "private-sessions": "Birthdays, couples, families — request booking.",
  "self-pickup": "Advance approval required — no automatic booking.",
};

/** Call / text / email request CTAs — never online checkout for these packages. */
export const SPECIAL_PACKAGE_REQUEST_CTAS = {
  call: {
    label: "Call to Request Booking",
    href: PUBLIC_PHONE.href,
  },
  text: {
    label: "Text to Request Booking",
    href: PUBLIC_SMS.href,
  },
  email: {
    label: "Email to Request Booking",
    /**
     * No public company inbox is published (see COMPANY_EMAIL in site-contact).
     * Route email requests through the existing Contact form instead of inventing a mailto address.
     */
    href: `/contact?subject=${encodeURIComponent(SPECIAL_PACKAGE_EMAIL_SUBJECT)}`,
  },
} as const;
