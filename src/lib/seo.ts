import type { Metadata } from "next";
import { DEFAULT_DEPOSIT_PERCENT } from "@/lib/payment-math";
import { DISCOUNTS, PLACEHOLDER_RATES } from "@/lib/pricing";
import { absoluteUrl, SITE_URL } from "@/lib/site-map";
import {
  BUSINESS_LEGAL_NAME,
  BUSINESS_NAME,
  COMPANY_ADDRESS,
  FREE_DELIVERY_MILES,
  INSTAGRAM,
  OVER_RADIUS_FEE_PER_MILE_USD,
  PUBLIC_PHONE,
  SAUNA_CAPACITY,
  SERVED_COMMUNITIES,
  SERVICE_AREA_HUB,
} from "@/lib/site-contact";

/** Facts every description below is built from, so copy can't drift from prices. */
const dollars = (cents: number) => `$${Math.round(cents / 100)}`;
export const LOWEST_DAY_RATE = dollars(Math.min(...Object.values(PLACEHOLDER_RATES)));
export const HIGHEST_DAY_RATE = dollars(Math.max(...Object.values(PLACEHOLDER_RATES)));
export const MAX_MULTI_DAY_DISCOUNT = `${Math.round(Math.max(...Object.values(DISCOUNTS)) * 100)}%`;

export const BUSINESS_DESCRIPTION =
  `${BUSINESS_NAME} rents a private, wood-fired sauna built into a trailer. We deliver it to homes, ` +
  `backyards and gatherings from our base in Damascus, Maryland, set it up, and pick it up when the ` +
  `rental ends. It seats ${SAUNA_CAPACITY.toLowerCase()} and heats with a Harvia wood stove.`;

export const SERVICE_SUMMARY =
  `Daily rentals from ${LOWEST_DAY_RATE} to ${HIGHEST_DAY_RATE} per day, up to ${MAX_MULTI_DAY_DISCOUNT} off ` +
  `multi-day stays, and a ${DEFAULT_DEPOSIT_PERCENT}% deposit to reserve. Free delivery within ` +
  `${FREE_DELIVERY_MILES} miles of Damascus, MD; $${OVER_RADIUS_FEE_PER_MILE_USD} per mile one-way beyond that.`;

/** Social preview image; the file lives at src/app/opengraph-image.png. */
const SHARE_IMAGE = "/opengraph-image.png";

/**
 * Metadata for one public page: title, description, canonical URL and matching
 * Open Graph / Twitter tags. `path` is the page's canonical path, e.g. "/pricing".
 */
export function pageMetadata(input: {
  title: string;
  description: string;
  path: string;
  /** Skip the " | Ember Sauna Co." suffix (used by the home page). */
  absoluteTitle?: boolean;
}): Metadata {
  const shareTitle = input.absoluteTitle ? input.title : `${input.title} | ${BUSINESS_NAME}`;
  return {
    title: input.absoluteTitle ? { absolute: input.title } : input.title,
    description: input.description,
    alternates: { canonical: input.path },
    openGraph: {
      title: shareTitle,
      description: input.description,
      url: input.path,
      siteName: BUSINESS_NAME,
      locale: "en_US",
      type: "website",
      images: [{ url: SHARE_IMAGE, alt: `${BUSINESS_NAME} wood-fired mobile sauna` }],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description: input.description,
      images: [SHARE_IMAGE],
    },
  };
}

type JsonLdObject = Record<string, unknown>;

const BUSINESS_ID = `${SITE_URL}/#business`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const SERVICE_ID = `${SITE_URL}/#sauna-rental`;

const STATES_SERVED = ["Maryland", "Virginia", "West Virginia", "District of Columbia"];

function areaServed(): JsonLdObject[] {
  return [
    ...SERVED_COMMUNITIES.map((name) => ({
      "@type": "City",
      name,
      containedInPlace: { "@type": "State", name: "Maryland" },
    })),
    ...STATES_SERVED.map((name) => ({ "@type": "State", name })),
  ];
}

/** Site-wide graph: the business and the website. Rendered once in the root layout. */
export function siteJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LocalBusiness",
        "@id": BUSINESS_ID,
        name: BUSINESS_NAME,
        legalName: BUSINESS_LEGAL_NAME,
        description: BUSINESS_DESCRIPTION,
        url: absoluteUrl("/"),
        logo: absoluteUrl("/images/logo.webp"),
        image: [absoluteUrl("/images/sauna-hero-full.webp"), absoluteUrl("/images/interior-benches.webp")],
        telephone: PUBLIC_PHONE.href.replace("tel:", ""),
        priceRange: `${LOWEST_DAY_RATE}–${HIGHEST_DAY_RATE} per day`,
        address: {
          "@type": "PostalAddress",
          streetAddress: COMPANY_ADDRESS.line,
          addressLocality: COMPANY_ADDRESS.city,
          addressRegion: COMPANY_ADDRESS.state,
          postalCode: COMPANY_ADDRESS.zip,
          addressCountry: "US",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: SERVICE_AREA_HUB.lat,
          longitude: SERVICE_AREA_HUB.lng,
        },
        areaServed: areaServed(),
        sameAs: [INSTAGRAM.href],
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: absoluteUrl("/"),
        name: BUSINESS_NAME,
        inLanguage: "en-US",
        publisher: { "@id": BUSINESS_ID },
      },
    ],
  };
}

const RATE_NAMES: Record<keyof typeof PLACEHOLDER_RATES, string> = {
  weekday: "Monday–Thursday daily rate",
  friday: "Friday daily rate",
  weekend: "Saturday–Sunday daily rate",
};

/** The rental service with its daily rates, for pages that describe what we sell. */
export function serviceJsonLd(pagePath: string): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": SERVICE_ID,
    name: "Mobile wood-fired sauna rental",
    serviceType: "Mobile sauna rental",
    description: `${BUSINESS_DESCRIPTION} ${SERVICE_SUMMARY}`,
    provider: { "@id": BUSINESS_ID },
    areaServed: areaServed(),
    url: absoluteUrl(pagePath),
    offers: (Object.keys(RATE_NAMES) as (keyof typeof PLACEHOLDER_RATES)[]).map((key) => ({
      "@type": "Offer",
      name: RATE_NAMES[key],
      url: absoluteUrl("/book"),
      priceCurrency: "USD",
      price: PLACEHOLDER_RATES[key] / 100,
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: PLACEHOLDER_RATES[key] / 100,
        priceCurrency: "USD",
        unitCode: "DAY",
        referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "DAY" },
      },
    })),
  };
}

export function faqJsonLd(items: readonly { question: string; text: string }[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.text },
    })),
  };
}

/** Home > page breadcrumb for a top-level page. */
export function breadcrumbJsonLd(name: string, path: string): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name, item: absoluteUrl(path) },
    ],
  };
}
