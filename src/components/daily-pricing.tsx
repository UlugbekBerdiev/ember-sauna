import Link from "next/link";
import { calculateRentalPrice, getDailyRateRows, PLACEHOLDER_RATES } from "@/lib/pricing";
import { FREE_DELIVERY_COPY } from "@/lib/site-contact";

/** Whole dollars read faster on a phone; cents only when there are any. */
export function formatPrice(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export const LOWEST_DAILY_PRICE = formatPrice(Math.min(...Object.values(PLACEHOLDER_RATES)));

/** Sample stays. Totals come from the same function checkout uses. */
const STAY_EXAMPLES = [
  { window: "Sat 5 PM – Mon 4 PM", dates: [new Date(2027, 0, 9), new Date(2027, 0, 10)] },
  { window: "Fri 5 PM – Mon 4 PM", dates: [new Date(2027, 0, 8), new Date(2027, 0, 9), new Date(2027, 0, 10)] },
  {
    window: "Thu 5 PM – Mon 4 PM",
    dates: [new Date(2027, 0, 7), new Date(2027, 0, 8), new Date(2027, 0, 9), new Date(2027, 0, 10)],
  },
];

export function DailyPricing() {
  return (
    <section className="pricing-band" id="pricing" aria-labelledby="daily-pricing-heading">
      <div className="pricing-band-inner">
        <p className="home-kicker">One simple rental</p>
        <h2 id="daily-pricing-heading">Daily rates</h2>
        <p className="pricing-included">Sauna trailer, delivery to an approved site and setup.</p>

        <ul className="rate-list">
          {getDailyRateRows().map((row) => (
            <li key={row.label}>
              <span>{row.label}</span>
              <p>
                <strong>{formatPrice(row.amountCents)}</strong> / day
              </p>
            </li>
          ))}
        </ul>

        <h3>Stay longer, pay less</h3>
        <ul className="stay-list">
          {STAY_EXAMPLES.map((stay) => {
            const price = calculateRentalPrice(stay.dates);
            const days = price.lineItems.length;
            return (
              <li key={days}>
                <p className="stay-head">
                  <span>{days} days</span>
                  <em>{Math.round(price.discountRate * 100)}% off</em>
                </p>
                <p className="stay-total">
                  <s aria-label={`Regular price ${formatPrice(price.subtotal)}`}>{formatPrice(price.subtotal)}</s>{" "}
                  <strong>{formatPrice(price.total)}</strong>
                </p>
                <p className="stay-window">Example: {stay.window}</p>
              </li>
            );
          })}
        </ul>
        <p className="pricing-small">4 days or more save 40%. Discounts apply automatically.</p>

        <Link className="home-button home-button-light pricing-book" href="/book">
          Check dates &amp; book
        </Link>
        <p className="pricing-small">A deposit reserves your date; the balance is due after delivery. {FREE_DELIVERY_COPY}</p>
      </div>
    </section>
  );
}
