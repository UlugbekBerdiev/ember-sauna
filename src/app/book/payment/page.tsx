"use client";

import { useState } from "react";
import Link from "next/link";
import { BookingShell } from "@/components/booking-shell";
import { CardCheckout } from "@/components/card-checkout";
import { BookingScheduleSummary } from "@/components/booking-schedule-summary";
import { PolicyAgreement } from "@/components/policy-agreement";
import { PromoCheckout, type PromoQuote } from "@/components/promo-checkout";
import { useBooking } from "@/lib/booking-store";
import { billableDateKeys, calculateRentalPrice, formatCurrency, fromDateKey, stayLengthNote } from "@/lib/pricing";
import { defaultStaySchedule } from "@/lib/booking-time";
import { checkDeliveryZip } from "@/lib/delivery-zip";
import { POLICY_REQUIRED_MESSAGE } from "@/lib/policy-acceptance";

export default function PaymentPage() {
  const { booking } = useBooking();
  const zipResult = checkDeliveryZip(booking.zip);
  const pricedSchedule = booking.checkInAt && booking.checkOutAt
    ? { checkInAt: booking.checkInAt, checkOutAt: booking.checkOutAt }
    : defaultStaySchedule(booking.dates, booking.checkInTime);
  const billedKeys = pricedSchedule
    ? billableDateKeys(booking.dates, pricedSchedule.checkInAt, pricedSchedule.checkOutAt)
    : [];
  const pricing = calculateRentalPrice(billedKeys.map(fromDateKey));
  const lengthNote = stayLengthNote(booking.dates.length, billedKeys.length);
  const datesKey = `${billedKeys.join(",")}|${booking.checkInAt}|${booking.checkOutAt}`;
  const [promo, setPromo] = useState<{ datesKey: string; quote: PromoQuote } | null>(null);
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [policyError, setPolicyError] = useState("");
  const activePromo = promo?.datesKey === datesKey ? promo.quote : null;
  const total = activePromo ? activePromo.totalCents : pricing.total;

  function markPolicyBlocked() {
    setPolicyError(POLICY_REQUIRED_MESSAGE);
  }

  return (
    <BookingShell activeStep={3}>
      <div className="container booking-layout">
        <section className="booking-panel" style={{margin: 0}} aria-labelledby="payment-heading">
          <p className="eyebrow">Secure card payment</p>
          <h1 id="payment-heading">Complete your booking</h1>
          {zipResult.status === "eligible" ? (
            <>
              <PromoCheckout
                key={datesKey}
                booking={booking}
                policyAccepted={policyAccepted}
                onPolicyBlocked={markPolicyBlocked}
                onQuote={(quote) => setPromo(quote ? { datesKey, quote } : null)}
              />
              <PolicyAgreement
                checked={policyAccepted}
                error={policyError}
                onChange={(checked) => {
                  setPolicyAccepted(checked);
                  if (checked) setPolicyError("");
                }}
              />
              {total > 0 && (
                <CardCheckout
                  booking={booking}
                  code={activePromo?.code ?? ""}
                  amountCents={total}
                  policyAccepted={policyAccepted}
                  onPolicyBlocked={markPolicyBlocked}
                />
              )}
              <div className="booking-actions"><Link className="link-arrow" href="/book/details">← Back to details</Link></div>
            </>
          ) : (
            <div className="checkout-placeholder">
              <p className="field-error">{zipResult.message}</p>
              <Link className="link-arrow" href="/book">Check delivery eligibility →</Link>
            </div>
          )}
        </section>
        <aside className="summary-card">
          <div className="summary-content">
            <p className="eyebrow">Order summary</p>
            <BookingScheduleSummary checkInAt={booking.checkInAt} checkOutAt={booking.checkOutAt} />
            {(booking.checkInAt || booking.checkOutAt) && <hr className="gold-rule" />}
            {pricing.lineItems.map(({ date, amount }) => <div className="summary-line" key={date.toISOString()}><p>{date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p><p>{formatCurrency(amount)}</p></div>)}
            {lengthNote && <p className="placeholder-note">{lengthNote}</p>}
            {!pricing.lineItems.length && <p>No dates selected. <Link className="link-arrow" href="/book">Choose dates</Link>.</p>}
            <hr className="gold-rule" />
            <div className="summary-line"><p>Rental subtotal</p><p>{formatCurrency(pricing.subtotal)}</p></div>
            {pricing.discount > 0 && <div className="summary-line"><p>{pricing.discountRate * 100}% multi-day discount</p><p>−{formatCurrency(pricing.discount)}</p></div>}
            {activePromo && <div className="summary-line"><p>Promo {activePromo.code} · {activePromo.percentOff}% off</p><p>−{formatCurrency(activePromo.discountCents)}</p></div>}
            <div className="summary-line summary-total"><p>Total</p><p>{formatCurrency(total)}</p></div>
            {booking.address && <><hr className="gold-rule" /><p>{booking.address}<br />{booking.city}, {booking.state} {booking.zip}</p></>}
            <p className="placeholder-note">Final production checkout must add configured delivery fees, taxes, deposit, legal agreement, server-side availability recheck, and a price snapshot before creating payment.</p>
          </div>
        </aside>
      </div>
    </BookingShell>
  );
}
