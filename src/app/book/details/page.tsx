"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { BookingShell } from "@/components/booking-shell";
import { BookingScheduleSummary } from "@/components/booking-schedule-summary";
import { useBooking } from "@/lib/booking-store";
import {
  ACCESS_NOTES_MAX,
  applyPhoneEdit,
  DELIVERY_STATES,
  detailErrors,
  formatPhone,
  normalizeState,
  type DetailField,
} from "@/lib/booking-details";
import { FREE_DELIVERY_COPY } from "@/lib/site-contact";

export default function DetailsPage() {
  const router = useRouter();
  const { booking, updateBooking } = useBooking();
  const [touched, setTouched] = useState<Partial<Record<DetailField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const state = normalizeState(booking.state);
  const errors = detailErrors({ ...booking, state });
  const errorFor = (name: DetailField) => (submitted || touched[name] ? errors[name] : undefined);
  const control = (name: DetailField) => ({
    className: "input",
    id: name,
    name,
    required: true,
    "aria-invalid": Boolean(errorFor(name)),
    "aria-describedby": errorFor(name) ? `${name}-error` : undefined,
    // Flag a field once something was typed in it; empty fields wait for Continue.
    onBlur: () => {
      if (String(booking[name]).trim()) setTouched((current) => ({ ...current, [name]: true }));
    },
  });
  const message = (name: DetailField) => errorFor(name)
    ? <p className="field-error" id={`${name}-error`} role="alert">{errorFor(name)}</p>
    : null;
  const field = (name: DetailField, label: string, options: { type?: string; autoComplete?: string; inputMode?: "numeric"; maxLength?: number; placeholder?: string } = {}) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input {...control(name)} {...options} value={booking[name]} onChange={(event) => updateBooking({ [name]: event.target.value })} />
      {message(name)}
    </div>
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!booking.checkInAt || !booking.checkOutAt) {
      router.push("/book");
      return;
    }
    const firstInvalid = Object.keys(errors)[0];
    if (firstInvalid) {
      setSubmitted(true);
      event.currentTarget.querySelector<HTMLElement>(`#${firstInvalid}`)?.focus();
      return;
    }
    updateBooking({ state, phone: formatPhone(booking.phone) });
    router.push("/book/payment");
  }

  return (
    <BookingShell activeStep={2}>
      <section className="booking-panel" aria-labelledby="details-heading">
        <p className="eyebrow">Delivery and contact</p>
        <h1 id="details-heading">Where should we bring the heat?</h1>
        <p>Enter your contact and delivery details. {FREE_DELIVERY_COPY}</p>
        <p className="placeholder-note">See how we use your details in our <Link className="link-arrow" href="/privacy">privacy policy</Link>.</p>
        <BookingScheduleSummary checkInAt={booking.checkInAt} checkOutAt={booking.checkOutAt} />
        <hr className="gold-rule" />
        <form className="form-grid" onSubmit={submit} noValidate>
          {field("firstName", "First name", { autoComplete: "given-name", maxLength: 40 })}
          {field("lastName", "Last name", { autoComplete: "family-name", maxLength: 40 })}
          {field("email", "Email", { type: "email", autoComplete: "email", maxLength: 120, placeholder: "name@example.com" })}
          <div className="field">
            <label htmlFor="phone">Mobile phone</label>
            <input
              {...control("phone")}
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="(443) 555-0123"
              value={formatPhone(booking.phone)}
              onChange={(event) => {
                const input = event.currentTarget;
                const next = applyPhoneEdit(booking.phone, input.value, input.selectionStart ?? input.value.length);
                input.value = next.value;
                input.setSelectionRange(next.caret, next.caret);
                updateBooking({ phone: next.value });
              }}
            />
            {message("phone")}
          </div>
          <div className="full">{field("address", "Delivery address", { autoComplete: "street-address", maxLength: 120, placeholder: "House number and street" })}</div>
          {field("city", "City", { autoComplete: "address-level2", maxLength: 60 })}
          <div className="field">
            <label htmlFor="state">State</label>
            <select {...control("state")} autoComplete="address-level1" value={state} onChange={(event) => updateBooking({ state: event.target.value })}>
              <option value="">Select a state</option>
              {DELIVERY_STATES.map(({ code, name }) => <option value={code} key={code}>{name}</option>)}
            </select>
            {message("state")}
          </div>
          {field("zip", "Delivery ZIP", { autoComplete: "postal-code", inputMode: "numeric", maxLength: 10 })}
          <div className="field full">
            <label htmlFor="notes">Delivery access (optional)</label>
            <p className="placeholder-note field-hint">Where should the trailer go, driveway or backyard? Tell us about gates and their width, hills or slopes, steps, soft ground, and low branches or wires.</p>
            <textarea
              {...control("notes")}
              required={false}
              maxLength={ACCESS_NOTES_MAX}
              placeholder="Example: Backyard, through a side gate about 10 ft wide, gentle uphill slope from the driveway."
              value={booking.notes}
              onChange={(event) => updateBooking({ notes: event.target.value })}
            />
            {message("notes")}
          </div>
          <div className="booking-actions full"><Link className="link-arrow" href="/book">← Back to dates</Link><button className="button" type="submit">Continue to payment</button></div>
        </form>
      </section>
    </BookingShell>
  );
}
