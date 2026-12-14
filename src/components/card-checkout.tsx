"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import type { BookingDetails } from "@/lib/booking-store";
import { calculateDepositCents, DEFAULT_DEPOSIT_PERCENT } from "@/lib/payment-math";
import { formatCurrency } from "@/lib/pricing";
import { rememberBookingTotal, trackBooking, trackBookingStarted } from "@/lib/tracking";

let stripePromiseCache: { key: string; promise: Promise<Stripe | null> } | null = null;

function getStripePromise(publishableKey: string) {
  if (!publishableKey.startsWith("pk_")) return null;
  if (stripePromiseCache?.key === publishableKey) return stripePromiseCache.promise;
  const promise = loadStripe(publishableKey);
  stripePromiseCache = { key: publishableKey, promise };
  return promise;
}

export function CardCheckout({
  booking,
  code,
  amountCents,
  depositPercent = DEFAULT_DEPOSIT_PERCENT,
  agreementAccepted,
  onAgreementBlocked,
}: {
  booking: BookingDetails;
  code: string;
  amountCents: number;
  depositPercent?: number;
  agreementAccepted: boolean;
  onAgreementBlocked?: () => void;
}) {
  const [clientSecret, setClientSecret] = useState("");
  const [publishableKey, setPublishableKey] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [resolvedPercent, setResolvedPercent] = useState(depositPercent);
  const [lockedDepositCents, setLockedDepositCents] = useState<number | null>(null);
  const depositCents = lockedDepositCents ?? calculateDepositCents(amountCents, resolvedPercent);
  const remainingCents = Math.max(0, amountCents - depositCents);
  const stripePromise = publishableKey ? getStripePromise(publishableKey) : null;

  useEffect(() => {
    let cancelled = false;
    fetch("/api/checkout/config")
      .then((response) => response.json())
      .then((data: { publishableKey?: string; depositPercent?: number }) => {
        if (cancelled) return;
        if (typeof data.publishableKey === "string") setPublishableKey(data.publishableKey);
        if (typeof data.depositPercent === "number") setResolvedPercent(data.depositPercent);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  // Promo / total changes must invalidate any PaymentIntent started at the old price.
  useEffect(() => {
    setClientSecret("");
    setLockedDepositCents(null);
    setMessage("");
  }, [code, amountCents, depositPercent]);

  useEffect(() => {
    setResolvedPercent(depositPercent);
  }, [depositPercent]);

  if (!publishableKey) {
    return <p className="placeholder-note">Card payment is not configured on this deployment.</p>;
  }

  async function start() {
    if (!agreementAccepted) {
      onAgreementBlocked?.();
      return;
    }
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/checkout/payment-intent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...booking, code, agreementAccepted: true }),
      });
      const result = await response.json().catch(() => ({})) as {
        message?: string;
        clientSecret?: string;
        depositPercent?: number;
        depositCents?: number;
        totalCents?: number;
      };
      if (!response.ok || !result.clientSecret) {
        throw new Error(result.message || "Card payment could not be started.");
      }
      if (typeof result.depositPercent === "number") setResolvedPercent(result.depositPercent);
      if (typeof result.totalCents === "number" && result.totalCents !== amountCents) {
        throw new Error("Promo totals changed. Refresh and start payment again.");
      }
      if (typeof result.depositCents === "number") setLockedDepositCents(result.depositCents);
      setClientSecret(result.clientSecret);
      trackBookingStarted(amountCents);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Card payment could not be started.");
    } finally {
      setPending(false);
    }
  }

  if (!clientSecret) {
    return (
      <div
        className="checkout-pay"
        onClickCapture={() => {
          if (!agreementAccepted) onAgreementBlocked?.();
        }}
      >
        <div className="deposit-breakdown" style={{ marginBottom: "1rem" }}>
          <p className="placeholder-note">
            A {resolvedPercent}% deposit secures your reservation. The remaining balance is due after
            delivery and setup.
          </p>
          <div className="summary-line"><p>Rental total</p><p>{formatCurrency(amountCents)}</p></div>
          <div className="summary-line"><p>Deposit ({resolvedPercent}%)</p><p>{formatCurrency(depositCents)}</p></div>
          <div className="summary-line"><p>Remaining after delivery</p><p>{formatCurrency(remainingCents)}</p></div>
        </div>
        <button
          className="button button-call"
          type="button"
          disabled={pending || !agreementAccepted || booking.dates.length === 0 || !stripePromise}
          onClick={start}
        >
          {pending ? "Starting payment" : `PAY ${resolvedPercent}% DEPOSIT`}
        </button>
        {message && <p className="placeholder-note">{message}</p>}
      </div>
    );
  }

  return (
    <Elements stripe={stripePromise} options={{ clientSecret, appearance: { theme: "night" } }}>
      <PayForm
        depositLabel={`Pay ${resolvedPercent}% deposit ${formatCurrency(depositCents)}`}
        totalCents={amountCents}
      />
    </Elements>
  );
}

function PayForm({ depositLabel, totalCents }: { depositLabel: string; totalCents: number }) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function pay(event: FormEvent) {
    event.preventDefault();
    if (!stripe || !elements) return;
    setPending(true);
    setMessage("");

    rememberBookingTotal(totalCents);
    const result = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: { return_url: `${window.location.origin}/book/confirmation` },
    });
    if (result.error) {
      setMessage(result.error.message || "The card payment was not completed.");
      setPending(false);
      return;
    }
    const paymentIntentId = result.paymentIntent?.id ?? "";
    try {
      const response = await fetch("/api/checkout/complete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ paymentIntentId }),
      });
      const saved = await response.json().catch(() => ({})) as { reference?: string; message?: string };
      if (!response.ok || !saved.reference) {
        throw new Error(saved.message || "The payment succeeded, but the booking was not saved.");
      }
      trackBooking(saved.reference, totalCents);
      router.push(`/book/confirmation?reference=${encodeURIComponent(saved.reference)}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The booking was not saved.");
      setPending(false);
    }
  }

  return (
    <form className="checkout-pay" onSubmit={pay}>
      <PaymentElement />
      <div className="booking-actions">
        <button className="button button-call" type="submit" disabled={pending || !stripe || !elements}>
          {pending ? "Confirming deposit" : depositLabel}
        </button>
      </div>
      {message && <p className="placeholder-note">{message}</p>}
    </form>
  );
}
