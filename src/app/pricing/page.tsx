import { DailyPricing } from "@/components/daily-pricing";
import { FramedPhoto } from "@/components/framed-photo";
import { PageFrame } from "@/components/page-frame";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, pageMetadata, serviceJsonLd } from "@/lib/seo";
import { DEFAULT_DEPOSIT_PERCENT } from "@/lib/payment-math";
import { DISCOUNTS, getDailyRateRows } from "@/lib/pricing";
import { photoBySrc } from "@/lib/site-photos";

const pricingPhoto = photoBySrc("/images/exterior-rear.webp");

const rateCopy = getDailyRateRows()
  .map((row) => `$${row.amountCents / 100} ${row.label.replace("—", "–")}`)
  .join(", ");

export const metadata = pageMetadata({
  title: "Mobile Sauna Rental Prices",
  description:
    `Daily rates for Ember's wood-fired mobile sauna: ${rateCopy}. Save ${DISCOUNTS[2]! * 100}–${DISCOUNTS[4]! * 100}% on multi-day stays; a ${DEFAULT_DEPOSIT_PERCENT}% deposit reserves your date.`,
  path: "/pricing",
});

export default function PricingPage() {
  return (
    <PageFrame className="pricing-page" eyebrow="Simple daily rentals" title="Rates" intro="Choose one day or stay in the heat longer.">
      <JsonLd data={[serviceJsonLd("/pricing"), breadcrumbJsonLd("Pricing", "/pricing")]} />
      <DailyPricing />
      <section className="section">
        <div className="container">
          <FramedPhoto className="wide" photo={pricingPhoto} sizes="(max-width: 760px) 100vw, 1120px" />
          <p>Choose a check-in time from 8:00 AM through 10:00 PM (default 5:00 PM) and a check-out time from 7:00 AM through 10:00 PM. Rental days follow the elapsed time from check-in to check-out: 24 hours or less is one day. One-day stays default to checkout two hours before check-in the next day (and cannot check out later). Multi-day stays default to one hour before check-in on the checkout date.</p>
        </div>
      </section>
    </PageFrame>
  );
}
