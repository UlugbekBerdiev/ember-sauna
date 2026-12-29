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
export const FREE_DELIVERY_MILES = 30;

/** One-way mileage fee beyond the free-delivery radius (USD per mile). */
export const OVER_RADIUS_FEE_PER_MILE_USD = 2;

export const OVER_RADIUS_DELIVERY_FEE_COPY =
  `Beyond ${FREE_DELIVERY_MILES} miles, a $${OVER_RADIUS_FEE_PER_MILE_USD} per mile one-way fee applies.`;

export const FREE_DELIVERY_COPY =
  `Delivery is free up to ${FREE_DELIVERY_MILES} miles from Damascus, MD. ${OVER_RADIUS_DELIVERY_FEE_COPY}`;

export const SERVICE_AREA_COPY = FREE_DELIVERY_COPY;

/** Hub for free-delivery radius map (Damascus, MD). */
export const SERVICE_AREA_HUB = {
  lat: 39.2884,
  lng: -77.2039,
  label: "Damascus, MD",
  address: COMPANY_ADDRESS.formatted,
  freeDeliveryMiles: FREE_DELIVERY_MILES,
} as const;

export type ServiceAreaRegionId = "md" | "va" | "wv" | "dc";

export type ServiceAreaRegion = {
  id: ServiceAreaRegionId;
  code: string;
  name: string;
  summary: string;
};

/** MD / VA / WV / DC service regions — anyone can book; free delivery within the hub radius. */
export const SERVICE_AREA_REGIONS: readonly ServiceAreaRegion[] = [
  {
    id: "md",
    code: "MD",
    name: "Maryland",
    summary:
      "Home base in Damascus. We deliver across Montgomery County and nearby Maryland communities—free within 30 miles, then $2 per mile one-way beyond that.",
  },
  {
    id: "va",
    code: "VA",
    name: "Virginia",
    summary:
      "Northern Virginia deliveries are welcome. Free within 30 miles of Damascus; farther addresses add a $2 per mile one-way fee. Book online with your delivery address.",
  },
  {
    id: "wv",
    code: "WV",
    name: "West Virginia",
    summary:
      "Eastern Panhandle locations within about 30 miles of Damascus qualify for free delivery. Beyond that radius, a $2 per mile one-way fee applies.",
  },
  {
    id: "dc",
    code: "DC",
    name: "Washington, D.C.",
    summary:
      "D.C. addresses are welcome. Free delivery inside the 30-mile Damascus radius; beyond that, a $2 per mile one-way fee applies. Share a suitable, accessible spot when you book.",
  },
] as const;

/** Compact region line for hero CTAs and other tight placements. */
export const SERVICE_AREA_STATES = SERVICE_AREA_REGIONS.map((region) => region.code).join(" · ");

/** Single home CTA label — order is MD VA DC WV per product copy. */
export const SERVICE_AREA_BUTTON_LABEL = "Service - MD VA DC WV";

export const SERVICE_AREA_PATH = "/service-area";

export function serviceAreaHref(regionId?: ServiceAreaRegionId) {
  return regionId ? `${SERVICE_AREA_PATH}#${regionId}` : SERVICE_AREA_PATH;
}

export const SAUNA_CAPACITY = "Up to 6 people";

/** Brand and legal names, as published on the site. */
export const BUSINESS_NAME = "Ember Sauna Co.";
export const BUSINESS_LEGAL_NAME = "BekaSolutions LLC";

/**
 * Communities the owner confirmed we deliver to. Delivery pricing still follows
 * FREE_DELIVERY_COPY: free within the radius, per-mile fee beyond it.
 */
export const MONTGOMERY_COUNTY_COMMUNITIES = [
  "Damascus",
  "Germantown",
  "Clarksburg",
  "Gaithersburg",
  "Rockville",
  "Bethesda",
  "Silver Spring",
] as const;

export const SERVED_COMMUNITIES = [...MONTGOMERY_COUNTY_COMMUNITIES, "Frederick"] as const;

export const SERVED_COMMUNITIES_COPY =
  `${SERVED_COMMUNITIES.slice(0, -1).join(", ")}, and ${SERVED_COMMUNITIES.at(-1)}`;
