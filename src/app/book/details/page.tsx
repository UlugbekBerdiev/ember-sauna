"use client";

import Link from "next/link";
import { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BookingShell } from "@/components/booking-shell";
import { BookingScheduleSummary } from "@/components/booking-schedule-summary";
import { useBooking } from "@/lib/booking-store";
import { FREE_DELIVERY_COPY } from "@/lib/site-contact";

export default function DetailsPage() {
  const router = useRouter();
  const { booking, updateBooking } = useBooking();
  const field = (name: keyof typeof booking, label: string, options: { type?: string; autoComplete?: string; required?: boolean } = {}) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input className="input" id={name} name={name} type={options.type} autoComplete={options.autoComplete} required={options.required ?? true} value={String(booking[name])} onChange={(event) => updateBooking({ [name]: event.target.value })} />
    </div>
  );

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!booking.checkInAt || !booking.checkOutAt) {
      router.push("/book");
      return;
    }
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
        <form className="form-grid" onSubmit={submit}>
          {field("firstName", "First name", { autoComplete: "given-name" })}
          {field("lastName", "Last name", { autoComplete: "family-name" })}
          {field("email", "Email", { type: "email", autoComplete: "email" })}
          {field("phone", "Mobile phone", { type: "tel", autoComplete: "tel" })}
          <div className="full">{field("address", "Delivery address", { autoComplete: "street-address" })}</div>
          {field("city", "City", { autoComplete: "address-level2" })}
          {field("state", "State", { autoComplete: "address-level1" })}
          <div className="field">
            <label htmlFor="zip">Delivery ZIP</label>
            <input
              className="input"
              id="zip"
              name="zip"
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={12}
              pattern="[0-9]{5}"
              value={booking.zip}
              required
              onChange={(event) => updateBooking({ zip: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="notes">Delivery or access notes (optional)</label>
            <textarea className="input" id="notes" value={booking.notes} onChange={(event) => updateBooking({ notes: event.target.value })} />
          </div>
          <div className="booking-actions full"><Link className="link-arrow" href="/book">← Back to dates</Link><button className="button" type="submit">Continue to payment</button></div>
        </form>
      </section>
    </BookingShell>
  );
}
