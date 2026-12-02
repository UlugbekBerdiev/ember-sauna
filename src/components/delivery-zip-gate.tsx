"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  checkDeliveryZip,
  OUTSIDE_DELIVERY_AREA_MESSAGE,
} from "@/lib/delivery-zip";
import { useBooking } from "@/lib/booking-store";
import { PUBLIC_PHONE, SERVICE_AREA_COPY } from "@/lib/site-contact";
import { SAUNA_LOADER_MS, SaunaLoadingOverlay, waitForMs } from "@/components/sauna-loading-overlay";

export function DeliveryZipGate({ children }: { children: React.ReactNode }) {
  const { booking, updateBooking } = useBooking();
  const [zipInput, setZipInput] = useState(booking.zip);
  const [checkedInput, setCheckedInput] = useState("");
  const [hasChecked, setHasChecked] = useState(false);
  const [showLoader, setShowLoader] = useState(false);

  useEffect(() => {
    if (!booking.zip) return;
    const timer = window.setTimeout(() => {
      setZipInput(booking.zip);
      setCheckedInput(booking.zip);
      setHasChecked(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [booking.zip]);

  const checked = hasChecked && checkedInput === zipInput.trim() ? checkDeliveryZip(checkedInput) : null;
  const eligible = checked?.status === "eligible" && booking.zip === checked.zip;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowLoader(true);
    await waitForMs(SAUNA_LOADER_MS);
    const result = checkDeliveryZip(zipInput);
    setZipInput(result.zip);
    setCheckedInput(result.zip);
    setHasChecked(true);
    if (result.status === "eligible") {
      updateBooking({ zip: result.zip });
    } else {
      updateBooking({ zip: "" });
    }
    setShowLoader(false);
  }

  return (
    <>
      <SaunaLoadingOverlay open={showLoader} message="Checking availability" />
      <section className="zip-gate container" aria-labelledby="zip-gate-heading">
        <div>
          <p className="eyebrow">Delivery eligibility</p>
          <h1 id="zip-gate-heading">First, where are we delivering?</h1>
          <p>Check your ZIP before choosing dates. {SERVICE_AREA_COPY}</p>
        </div>
        <form className="zip-gate-form" onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="delivery-zip">Delivery ZIP code</label>
            <input
              className="input"
              id="delivery-zip"
              name="delivery-zip"
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={12}
              pattern="[0-9]{5}"
              required
              value={zipInput}
              aria-describedby={checked ? "zip-eligibility-message" : undefined}
              aria-invalid={checked && checked.status !== "eligible" ? true : undefined}
              onChange={(event) => setZipInput(event.target.value)}
              placeholder="20872"
              disabled={showLoader}
            />
          </div>
          <button className="button" type="submit" disabled={showLoader}>Check availability</button>
        </form>
        <div id="zip-eligibility-message" className="zip-result" aria-live="polite">
          {checked?.status === "eligible" && (
            <p className="zip-result-success">Delivery is available in {checked.zip}. Choose your dates below.</p>
          )}
          {checked?.status === "malformed" && <p className="field-error">{checked.message}</p>}
          {checked?.status === "outside" && (
            <p className="field-error">
              {OUTSIDE_DELIVERY_AREA_MESSAGE}{" "}
              <a href={PUBLIC_PHONE.href}>{PUBLIC_PHONE.display}</a>
            </p>
          )}
        </div>
      </section>
      {eligible ? children : (
        <section className="container zip-gate-locked" aria-label="Booking dates locked">
          <p>Enter an eligible delivery ZIP to view dates and continue booking online.</p>
        </section>
      )}
    </>
  );
}
