import { Suspense } from "react";
import { BookingCalendar } from "@/components/booking-calendar";
import { BookingShell } from "@/components/booking-shell";
import { FREE_DELIVERY_COPY } from "@/lib/site-contact";
import { pageMetadata } from "@/lib/seo";
import { DEFAULT_DEPOSIT_PERCENT } from "@/lib/payment-math";

export const metadata = pageMetadata({
  title: "Book a Mobile Sauna Rental",
  description:
    `Check open dates and book Ember's wood-fired mobile sauna online. Choose your check-in and check-out times; a ${DEFAULT_DEPOSIT_PERCENT}% deposit reserves your date.`,
  path: "/book",
});

export default function BookPage() {
  return (
    <BookingShell activeStep={1}>
      <Suspense fallback={<p className="container">Loading booking calendar…</p>}>
        <BookingCalendar />
      </Suspense>
      <aside className="delivery-note container" aria-label="Delivery">
        <p className="eyebrow">Delivery</p>
        <p>{FREE_DELIVERY_COPY} Anyone can book online — enter your delivery address on the next step.</p>
      </aside>
    </BookingShell>
  );
}
