"use client";

import { FormEvent, useState } from "react";
import type { BookingDetails } from "@/lib/booking-store";
import { trackMetaBookingSuccess } from "@/lib/meta-pixel";

export type PromoQuote = {
  code: string;
  percentOff: number;
  discountCents: number;
  totalCents: number;
  reusable: boolean;
  expiresAt: string | null;
};

export function PromoCheckout({
  booking,
  onQuote,
  agreementAccepted,
  onAgreementBlocked,
}: {
  booking: BookingDetails;
  onQuote: (quote: PromoQuote | null) => void;
  agreementAccepted: boolean;
  onAgreementBlocked?: () => void;
}) {
  const [code, setCode] = useState("");
  const [quote, setQuote] = useState<PromoQuote | null>(null);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [reference, setReference] = useState("");

  async function apply(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    setReference("");
    try {
      const next = await postQuote("/api/checkout/promo", {
        code,
        dates: booking.dates,
        checkInTime: booking.checkInTime,
        checkOutTime: booking.checkOutTime,
      });
      setQuote(next);
      onQuote(next);
      setMessage(
        next.totalCents === 0
          ? next.reusable
            ? `${next.code} covers the full total. Confirm to finish this free booking.`
            : `${next.code} covers the full total. Confirm to use this one-time code.`
          : next.reusable
            ? `${next.code} takes ${next.percentOff}% off. Continue with card payment for the remaining balance.`
            : `${next.code} takes ${next.percentOff}% off. The code stays unused until the card payment succeeds.`,
      );
    } catch (error) {
      setQuote(null);
      onQuote(null);
      setMessage(error instanceof Error ? error.message : "That code is not valid.");
    } finally {
      setPending(false);
    }
  }

  async function confirm() {
    if (!quote || quote.totalCents !== 0) return;
    if (!agreementAccepted) {
      onAgreementBlocked?.();
      return;
    }
    setPending(true);
    setMessage("");
    try {
      const result = await postJson("/api/checkout/redeem", {
        ...booking,
        code: quote.code,
        agreementAccepted: true,
      });
      const nextReference = String(result.reference ?? "");
      setReference(nextReference);
      if (nextReference) {
        trackMetaBookingSuccess({ orderId: nextReference, value: 0 });
      }
      setMessage(`${quote.code} is used. Your booking is confirmed.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "That code could not be used.");
    } finally {
      setPending(false);
    }
  }

  if (reference) {
    return (
      <div className="checkout-placeholder">
        <p className="eyebrow">Booking confirmed</p>
        <p>
          Reference <strong>{reference}</strong>.
          {quote?.reusable
            ? " Your discount was applied."
            : " The promo code can only be used once."}
          {" "}A confirmation email is on the way to {booking.email || "your inbox"}.
        </p>
      </div>
    );
  }

  return (
    <form className="form-grid" onSubmit={apply}>
      <div className="field">
        <label htmlFor="promo-code">Promo code</label>
        <input
          className="input"
          id="promo-code"
          name="promo-code"
          autoComplete="off"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="EMBER-XXXXXX"
        />
      </div>
      <div className="field" style={{ alignSelf: "end" }}>
        <button className="button" id="apply-promo" type="submit" disabled={pending || booking.dates.length === 0}>
          Apply code
        </button>
      </div>
      {message && <p className="full placeholder-note">{message}</p>}
      {quote && quote.totalCents === 0 && (
        <div
          className="full"
          onClickCapture={() => {
            if (!agreementAccepted) onAgreementBlocked?.();
          }}
        >
          <button
            className="button"
            type="button"
            disabled={pending || !agreementAccepted}
            onClick={confirm}
          >
            Confirm free booking
          </button>
        </div>
      )}
    </form>
  );
}

async function postQuote(path: string, body: unknown) {
  const result = await postJson(path, body);
  if (
    typeof result.code !== "string"
    || typeof result.percentOff !== "number"
    || typeof result.discountCents !== "number"
    || typeof result.totalCents !== "number"
    || typeof result.reusable !== "boolean"
  ) {
    throw new Error("That code is not valid.");
  }
  return {
    code: result.code,
    percentOff: result.percentOff,
    discountCents: result.discountCents,
    totalCents: result.totalCents,
    reusable: result.reusable,
    expiresAt: typeof result.expiresAt === "string" ? result.expiresAt : null,
  } satisfies PromoQuote;
}

async function postJson(path: string, body: unknown) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({})) as {
    message?: string;
    reference?: string;
    code?: string;
    percentOff?: number;
    discountCents?: number;
    totalCents?: number;
    reusable?: boolean;
    expiresAt?: string | null;
  };
  if (!response.ok) throw new Error(result.message || "That code is not valid.");
  return result;
}
