"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookingShell } from "@/components/booking-shell";
import type { BookingDetails } from "@/lib/booking-store";
import { defaultStaySchedule } from "@/lib/booking-time";
import { trackMetaBookingSuccess } from "@/lib/meta-pixel";
import { billableDateKeys, calculateRentalPrice, fromDateKey } from "@/lib/pricing";

export default function ConfirmationPage() {
  return (
    <Suspense fallback={<BookingShell activeStep={3}><section className="booking-panel"><p>Confirming your booking</p></section></BookingShell>}>
      <Confirmation />
    </Suspense>
  );
}

function readStoredBooking(): Partial<BookingDetails> | null {
  try {
    const raw = sessionStorage.getItem("ember-booking");
    return raw ? JSON.parse(raw) as Partial<BookingDetails> : null;
  } catch {
    return null;
  }
}

function Confirmation() {
  const params = useSearchParams();
  const initialReference = params.get("reference") ?? "";
  const paymentIntentId = params.get("payment_intent") ?? "";
  const failed = params.get("redirect_status") === "failed";
  const [reference, setReference] = useState(initialReference);
  const trackedReference = useRef("");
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

  useEffect(() => {
    if (!reference || trackedReference.current === reference) return;
    trackedReference.current = reference;
    const stored = readStoredBooking();
    const dates = stored?.dates ?? [];
    const checkInTime = stored?.checkInTime ?? "";
    const checkInAt = stored?.checkInAt ?? "";
    const checkOutAt = stored?.checkOutAt ?? "";
    const pricedSchedule = checkInAt && checkOutAt
      ? { checkInAt, checkOutAt }
      : defaultStaySchedule(dates, checkInTime);
    const billedKeys = pricedSchedule
      ? billableDateKeys(dates, pricedSchedule.checkInAt, pricedSchedule.checkOutAt)
      : [];
    const valueCents = billedKeys.length
      ? calculateRentalPrice(billedKeys.map(fromDateKey)).total
      : undefined;
    trackMetaBookingSuccess({
      orderId: reference,
      value: typeof valueCents === "number" ? valueCents / 100 : undefined,
    });
  }, [reference]);

  return (
    <BookingShell activeStep={3}>
      <section className="booking-panel" aria-labelledby="confirmation-heading">
        <p className="eyebrow">Booking request</p>
        <h1 id="confirmation-heading">{reference ? "Request received" : "Confirming your booking"}</h1>
        {reference && (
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
