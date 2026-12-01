import { Suspense } from "react";
import { BookingCalendar } from "@/components/booking-calendar";
import { BookingShell } from "@/components/booking-shell";
import { DeliveryZipGate } from "@/components/delivery-zip-gate";

export const metadata = { title: "Choose dates" };

export default function BookPage() {
  return (
    <BookingShell activeStep={1}>
      <DeliveryZipGate>
        <Suspense fallback={<p className="container">Loading booking calendar…</p>}>
          <BookingCalendar />
        </Suspense>
      </DeliveryZipGate>
    </BookingShell>
  );
}
