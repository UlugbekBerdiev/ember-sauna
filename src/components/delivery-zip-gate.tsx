"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  checkDeliveryZip,
  OUTSIDE_DELIVERY_AREA_MESSAGE,
} from "@/lib/delivery-zip";
import { useBooking } from "@/lib/booking-store";
import { PUBLIC_PHONE, SERVICE_AREA_COPY } from "@/lib/site-contact";

export function DeliveryZipGate() {
  const { booking, updateBooking } = useBooking();
  const [zipInput, setZipInput] = useState(booking.zip);
  const [checkedInput, setCheckedInput] = useState("");
  const [hasChecked, setHasChecked] = useState(false);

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

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = checkDeliveryZip(zipInput);
    setZipInput(result.zip);
    setCheckedInput(result.zip);
    setHasChecked(true);
    if (result.status === "eligible") {
      updateBooking({ zip: result.zip });
    } else {
      updateBooking({ zip: "" });
    }
  }

  return (
    <section className="zip-gate container" aria-labelledby="zip-gate-heading">
      <div>
        <p className="eyebrow">Optional delivery check</p>
        <h2 id="zip-gate-heading">Check delivery for your ZIP</h2>
        <p>Confirm we serve your area whenever you like — dates stay available either way. {SERVICE_AREA_COPY}</p>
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
            value={zipInput}
            aria-describedby={checked ? "zip-eligibility-message" : undefined}
            aria-invalid={checked && checked.status !== "eligible" ? true : undefined}
            onChange={(event) => setZipInput(event.target.value)}
            placeholder="20872"
          />
        </div>
        <button className="button" type="submit">Check delivery for my ZIP</button>
      </form>
      <div id="zip-eligibility-message" className="zip-result" aria-live="polite">
        {checked?.status === "eligible" && (
          <p className="zip-result-success">Delivery is available in {checked.zip}. Continue with your dates above when you are ready.</p>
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
  );
}
