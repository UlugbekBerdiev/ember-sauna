"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AddressAutocomplete } from "@/components/address-autocomplete";
import { BookingShell } from "@/components/booking-shell";
import { BookingScheduleSummary } from "@/components/booking-schedule-summary";
import { useBooking } from "@/lib/booking-store";
import { checkDeliveryZip } from "@/lib/delivery-zip";

export default function DetailsPage() {
  const router = useRouter();
  const { booking, updateBooking } = useBooking();
  const [zipError, setZipError] = useState("");
  const [addressError, setAddressError] = useState("");
  const field = (name: keyof typeof booking, label: string, options: { type?: string; autoComplete?: string; required?: boolean } = {}) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input className="input" id={name} name={name} type={options.type} autoComplete={options.autoComplete} required={options.required ?? true} value={String(booking[name])} onChange={(event) => updateBooking({ [name]: event.target.value })} />
    </div>
  );

  function clearSelectedAddress() {
    updateBooking({
      placeId: "",
      addressLabel: "",
      address: "",
      city: "",
      state: "",
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!booking.checkInAt || !booking.checkOutAt) {
      router.push("/book");
      return;
    }
    const zipResult = checkDeliveryZip(booking.zip);
    if (zipResult.status !== "eligible") {
      setZipError(zipResult.message);
      return;
    }
    if (!booking.placeId || !booking.address || !booking.city || !booking.state) {
      setAddressError("Choose a delivery address from the suggestions.");
      return;
    }
    setZipError("");
    setAddressError("");
    router.push("/book/payment");
  }

  const selectedAddress = booking.placeId
    ? {
        placeId: booking.placeId,
        label: booking.addressLabel || `${booking.address}, ${booking.city}, ${booking.state} ${booking.zip}`,
        address: booking.address,
        city: booking.city,
        state: booking.state,
        zip: booking.zip,
      }
    : null;

  return (
    <BookingShell activeStep={2}>
      <section className="booking-panel" aria-labelledby="details-heading">
        <p className="eyebrow">Delivery and contact</p>
        <h1 id="details-heading">Where should we bring the heat?</h1>
        <p>Enter your contact and delivery details. Your delivery ZIP was verified before date selection and is checked again when booking.</p>
        <BookingScheduleSummary checkInAt={booking.checkInAt} checkOutAt={booking.checkOutAt} />
        <hr className="gold-rule" />
        <form className="form-grid" onSubmit={submit}>
          {field("firstName", "First name", { autoComplete: "given-name" })}
          {field("lastName", "Last name", { autoComplete: "family-name" })}
          {field("email", "Email", { type: "email", autoComplete: "email" })}
          {field("phone", "Mobile phone", { type: "tel", autoComplete: "tel" })}
          <div className="full">
            <AddressAutocomplete
              zip={booking.zip}
              value={selectedAddress}
              error={addressError}
              onClear={() => {
                setAddressError("");
                clearSelectedAddress();
              }}
              onSelect={(address) => {
                setAddressError("");
                setZipError("");
                updateBooking({
                  placeId: address.placeId,
                  addressLabel: address.label,
                  address: address.address,
                  city: address.city,
                  state: address.state,
                  zip: address.zip,
                });
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="unit">Apartment / unit (optional)</label>
            <input
              className="input"
              id="unit"
              name="unit"
              type="text"
              autoComplete="address-line2"
              value={booking.unit}
              onChange={(event) => updateBooking({ unit: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="zip">Verified delivery ZIP</label>
            <input className="input" id="zip" name="zip" type="text" autoComplete="postal-code" value={booking.zip} readOnly required />
            <p className="placeholder-note">To use a different ZIP, <Link className="link-arrow" href="/book">check eligibility again</Link>.</p>
            {zipError && <p className="field-error" role="alert">{zipError}</p>}
          </div>
          <div className="field full">
            <label htmlFor="notes">Delivery or access notes (optional)</label>
            <textarea className="input" id="notes" value={booking.notes} onChange={(event) => updateBooking({ notes: event.target.value })} />
          </div>
          <div className="booking-actions full"><Link className="link-arrow" href="/book">← Back to dates</Link><button className="button" type="submit">Continue to payment</button></div>
        </form>
      </section>
    </BookingShell>
  );
}
