export const PUBLIC_PHONE = {
  display: "(443) 537-0266",
  href: "tel:+14435370266",
  /** Digits-only for sms: / tel: schemes that prefer no country prefix formatting. */
  digits: "4435370266",
} as const;

/** Mobile-friendly SMS deep link to the public business number. */
export const PUBLIC_SMS = {
  href: `sms:${PUBLIC_PHONE.digits}`,
} as const;

/** Public site does not publish a company inbox; owner booking mail uses BOOKING_NOTIFY_EMAIL. */
export const COMPANY_EMAIL = {
  note: "Configure BOOKING_NOTIFY_EMAIL (or ADMIN_EMAIL) for owner booking notifications.",
} as const;

export const COMPANY_ADDRESS = {
  line: "24824 Showbarn Cir",
  city: "Damascus",
  state: "MD",
  zip: "20872",
  formatted: "24824 Showbarn Cir, Damascus, MD 20872",
} as const;

export const INSTAGRAM = {
  handle: "@ember_saunaco",
  href: "https://www.instagram.com/ember_saunaco/",
} as const;

/** Free-delivery radius; shown on book/details and shared site copy. */
export const FREE_DELIVERY_COPY =
  "Delivery is free up to 30 miles from Damascus, MD.";

export const SERVICE_AREA_COPY = FREE_DELIVERY_COPY;

/** Compact region line for hero CTAs and other tight placements. */
export const SERVICE_AREA_STATES = "MD · VA · WV · DC";

export const SAUNA_CAPACITY = "Up to 6 people";