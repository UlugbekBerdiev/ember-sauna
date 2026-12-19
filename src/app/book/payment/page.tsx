"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookingShell } from "@/components/booking-shell";
import { CardCheckout } from "@/components/card-checkout";
import { BookingScheduleSummary } from "@/components/booking-schedule-summary";
import { CustomerAgreementCheckout } from "@/components/customer-agreement-checkout";
import { PromoCheckout, type PromoQuote } from "@/components/promo-checkout";
import { useBooking } from "@/lib/booking-store";
import { billableDateKeys, calculateRentalPrice, formatCurrency, fromDateKey, stayLengthNote } from "@/lib/pricing";
import { defaultStaySchedule } from "@/lib/booking-time";
import { AGREEMENT_REQUIRED_MESSAGE } from "@/lib/customer-agreement";
import { calculateDepositCents, DEFAULT_DEPOSIT_PERCENT } from "@/lib/payment-math";

export default function PaymentPage() {
  const { booking } = useBooking();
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
  const [agreementAccepted, setAgreementAccepted] = useState(false);
  const [agreementError, setAgreementError] = useState("");
  const [depositPercent, setDepositPercent] = useState(DEFAULT_DEPOSIT_PERCENT);
  const [testMode, setTestMode] = useState(true);
  const activePromo = promo?.datesKey === datesKey ? promo.quote : null;
  const total = activePromo ? activePromo.totalCents : pricing.total;
  const depositCents = calculateDepositCents(total, depositPercent);
  const remainingCents = Math.max(0, total - depositCents);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/checkout/config")
      .then((response) => response.json())
      .then((data: { depositPercent?: number; testMode?: boolean }) => {
        if (cancelled) return;
        if (typeof data.depositPercent === "number") setDepositPercent(data.depositPercent);
        if (typeof data.testMode === "boolean") setTestMode(data.testMode);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  function markAgreementBlocked() {
    setAgreementError(AGREEMENT_REQUIRED_MESSAGE);
  }

  return (
    <BookingShell activeStep={3}>
      <div className="container booking-layout">
        <section className="booking-panel" style={{margin: 0}} aria-labelledby="payment-heading">
          <p className="eyebrow">Secure deposit payment{testMode ? " · TEST MODE" : ""}</p>
          <h1 id="payment-heading">Secure your reservation</h1>
          <p className="placeholder-note">
            Pay a {depositPercent}% deposit today to lock your dates. The remaining balance is collected after delivery and setup.
          </p>
          <PromoCheckout
            key={datesKey}
            booking={booking}
            agreementAccepted={agreementAccepted}
            onAgreementBlocked={markAgreementBlocked}
            onQuote={(quote) => setPromo(quote ? { datesKey, quote } : null)}
          />
          <CustomerAgreementCheckout
            checked={agreementAccepted}
            error={agreementError}
            onChange={(checked) => {
              setAgreementAccepted(checked);
              if (checked) setAgreementError("");
            }}
          />
          {total > 0 && (
            <CardCheckout
              key={`${activePromo?.code ?? ""}:${total}:${depositPercent}`}
              booking={booking}
              code={activePromo?.code ?? ""}
              amountCents={total}
              depositPercent={depositPercent}
              agreementAccepted={agreementAccepted}
              onAgreementBlocked={markAgreementBlocked}
            />
          )}
          <div className="booking-actions"><Link className="link-arrow" href="/book/details">← Back to details</Link></div>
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
            {total > 0 && (
              <>
                <div className="summary-line"><p>Deposit due today ({depositPercent}%)</p><p>{formatCurrency(depositCents)}</p></div>
                <div className="summary-line"><p>Remaining after delivery</p><p>{formatCurrency(remainingCents)}</p></div>
              </>
            )}
            {booking.address && <><hr className="gold-rule" /><p>{booking.address}<br />{booking.city}, {booking.state} {booking.zip}</p></>}
          </div>
        </aside>
      </div>
    </BookingShell>
  );
}
