import { Suspense } from "react";
import { BookingCalendar } from "@/components/booking-calendar";
import { BookingShell } from "@/components/booking-shell";
import { FREE_DELIVERY_COPY } from "@/lib/site-contact";

export const metadata = { title: "Choose dates" };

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
