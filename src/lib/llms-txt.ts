import { faqs } from "@/lib/faq-content";
import { DEFAULT_DEPOSIT_PERCENT } from "@/lib/payment-math";
import { DISCOUNTS, getDailyRateRows } from "@/lib/pricing";
import { BUSINESS_DESCRIPTION } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site-map";
import {
  BUSINESS_LEGAL_NAME,
  BUSINESS_NAME,
  COMPANY_ADDRESS,
  FREE_DELIVERY_COPY,
  INSTAGRAM,
  PUBLIC_PHONE,
  SAUNA_CAPACITY,
  SERVED_COMMUNITIES_COPY,
} from "@/lib/site-contact";

const PAGES: [string, string, string][] = [
  ["Home", "/", "What Ember is, daily rates, photos, and how delivery works."],
  ["Book online", "/book", "Booking calendar: pick dates and times, then pay a deposit by card."],
  ["Pricing", "/pricing", "Daily rates, multi-day discounts, and check-in/check-out rules."],
  ["The sauna", "/sauna", "Photos and details of the sauna trailer, inside and out."],
  ["Service area", "/service-area", "Delivery regions (MD, DC, VA, WV), delivery fees, and the rental process."],
  ["Sauna rental in Montgomery County", "/sauna-rental-montgomery-county", "Local delivery details for Montgomery County, Maryland."],
  ["Sauna rental for events", "/sauna-rental-events", "Planning a sauna for parties, retreats, and gatherings."],
  ["FAQ", "/faq", "Answers about pricing, delivery, timing, capacity, booking, and cancellations."],
  ["Contact", "/contact", "Phone, address, and a contact form."],
  ["Customer agreement", "/agreement", "Rental terms, safety rules, and liability waiver."],
];

const pct = (rate = 0) => `${Math.round(rate * 100)}%`;

/** Plain-text summary for AI assistants, following the llms.txt proposal (llmstxt.org). */
export function buildLlmsTxt() {
  const rates = getDailyRateRows()
    .map((row) => `- ${row.label.replace("—", "–")}: $${row.amountCents / 100} per day`)
    .join("\n");
  const discounts = `${pct(DISCOUNTS[2])} off 2 days, ${pct(DISCOUNTS[3])} off 3 days, ${pct(DISCOUNTS[4])} off 4 or more days`;

  return `# ${BUSINESS_NAME}

> ${BUSINESS_DESCRIPTION}

${BUSINESS_NAME} (operated by ${BUSINESS_LEGAL_NAME}) is a mobile sauna rental business in Damascus, Maryland, USA. Customers rent the sauna by the day; we tow it to their address, set it up, and collect it at check-out.

## Service

- Service: mobile wood-fired sauna rental, delivered and set up
- Capacity: ${SAUNA_CAPACITY.toLowerCase()} at a time
- Heat: Harvia wood stove
- Check-in: any time from 8:00 AM to 10:00 PM (default 5:00 PM); check-out from 7:00 AM to 10:00 PM
- Booking: online at ${absoluteUrl("/book")}; a ${DEFAULT_DEPOSIT_PERCENT}% deposit by card reserves the date, and the balance is due after delivery

## Prices

${rates}
- Multi-day discounts: ${discounts}

## Delivery area

- Based in Damascus, Maryland
- ${FREE_DELIVERY_COPY}
- Communities served include ${SERVED_COMMUNITIES_COPY}, and surrounding Maryland and DMV communities
- Regions: Maryland, Washington D.C., Virginia, and West Virginia

## Contact

- Website: ${absoluteUrl("/")}
- Phone: ${PUBLIC_PHONE.display}
- Address: ${COMPANY_ADDRESS.formatted}
- Instagram: ${INSTAGRAM.href}

## Pages

${PAGES.map(([title, path, note]) => `- [${title}](${absoluteUrl(path)}): ${note}`).join("\n")}

## Frequently asked questions

${faqs.map((item) => `### ${item.question}\n\n${item.text}`).join("\n\n")}
`;
}
