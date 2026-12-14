"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookingShell } from "@/components/booking-shell";
import { rememberedBookingTotal, trackBooking } from "@/lib/tracking";

export default function ConfirmationPage() {
  return (
    <Suspense fallback={<BookingShell activeStep={3}><section className="booking-panel"><p>Confirming your booking</p></section></BookingShell>}>
      <Confirmation />
    </Suspense>
  );
}

function Confirmation() {
  const params = useSearchParams();
  const initialReference = params.get("reference") ?? "";
  const paymentIntentId = params.get("payment_intent") ?? "";
  const failed = params.get("redirect_status") === "failed";
  /** Balance Checkout success_url from admin Send Payment Link sets balance=1. */
  const isBalancePayment = params.get("balance") === "1";
  const [reference, setReference] = useState(initialReference);
  const [message, setMessage] = useState(
    initialReference
      ? ""
      : failed
        ? "The card payment was not completed."
        : paymentIntentId
          ? "Confirming your payment."
          : "This page opens after a card payment.",
  );

  useEffect(() => {
    if (reference || !paymentIntentId || failed) return;
    let cancelled = false;
    void fetch("/api/checkout/complete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ paymentIntentId }),
    })
      .then(async (response) => {
        const result = await response.json().catch(() => ({})) as { reference?: string; message?: string };
        if (cancelled) return;
        if (!response.ok || !result.reference) {
          setMessage(result.message || "The booking was not saved.");
          return;
        }
        // Drop the payment secret from the address bar before anything is measured.
        window.history.replaceState(null, "", `/book/confirmation?reference=${encodeURIComponent(result.reference)}`);
        trackBooking(result.reference, rememberedBookingTotal());
        setReference(result.reference);
        setMessage("");
      })
      .catch(() => {
        if (!cancelled) setMessage("The booking was not saved.");
      });
    return () => {
      cancelled = true;
    };
  }, [failed, paymentIntentId, reference]);

  const heading = !reference
    ? "Confirming your booking"
    : isBalancePayment
      ? "Balance paid"
      : "Request received";

  return (
    <BookingShell activeStep={3}>
      <section className="booking-panel" aria-labelledby="confirmation-heading">
        <p className="eyebrow">{isBalancePayment ? "Payment complete" : "Booking request"}</p>
        <h1 id="confirmation-heading">{heading}</h1>
        {reference && isBalancePayment && (
          <p>
            Reference <strong>{reference}</strong>. Your remaining balance payment succeeded — this
            booking is now <strong>Fully Paid</strong>. Thank you. Ember will be in touch if anything
            else is needed before delivery.
          </p>
        )}
        {reference && !isBalancePayment && (
          <p>
            Reference <strong>{reference}</strong>. Payment succeeded and your request is pending Ember review.
            You will receive an email acknowledgment now, then a confirmation email after approval.
          </p>
        )}
        {!reference && <p>{message}</p>}
        <div className="booking-actions">
          <Link className="link-arrow" href="/">Back to Ember</Link>
        </div>
      </section>
    </BookingShell>
  );
}
