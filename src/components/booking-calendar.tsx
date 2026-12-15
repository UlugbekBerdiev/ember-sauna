"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BookingScheduleSummary } from "@/components/booking-schedule-summary";
import { calculateRentalPrice, formatCurrency, fromDateKey, getDailyRate, toDateKey } from "@/lib/pricing";
import { useBooking } from "@/lib/booking-store";
import { calculateDepositCents, DEFAULT_DEPOSIT_PERCENT } from "@/lib/payment-math";
import {
  addDays,
  businessDateKey,
  calculateBookingSchedule,
  dayStatus,
  daysBetween,
  DEFAULT_START_TIME,
  formatClock,
  MAX_RENTAL_DAYS,
  rentalDateKeys,
  START_TIME_OPTIONS,
  startTimesFor,
  stayHours,
  checkOutTimeFor,
  type DayStatus,
  type StayWindow,
} from "@/lib/booking-time";

const weekdays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

function buildMonth(year: number, month: number) {
  const count = new Date(year, month + 1, 0).getDate();
  const leading = new Date(year, month, 1).getDay();
  return [...Array(leading).fill(null), ...Array.from({ length: count }, (_, index) => new Date(year, month, index + 1))];
}

function dayNote(status: DayStatus) {
  if (status.kind === "booked") return "Booked";
  if (status.canStart && status.startFrom && (status.kind === "partial" || status.startFrom !== START_TIME_OPTIONS[0])) {
    return `from ${formatClock(status.startFrom).replace(":00", "").replace(" ", "").toLowerCase()}`;
  }
  if (status.kind === "partial" && !status.canStart) return "out only";
  return "";
}

export function BookingCalendar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { booking, updateBooking } = useBooking();
  const now = useMemo(() => new Date(), []);
  const today = businessDateKey(now);
  const [stays, setStays] = useState<StayWindow[]>([]);
  const [availabilityReady, setAvailabilityReady] = useState(false);
  const [depositPercent, setDepositPercent] = useState(DEFAULT_DEPOSIT_PERCENT);
  const initial = searchParams.get("date");
  const initialKey = initial && /^\d{4}-\d{2}-\d{2}$/.test(initial) && initial >= today ? initial : "";
  const [start, setStart] = useState(initialKey);
  const [end, setEnd] = useState(initialKey ? addDays(initialKey, 1) : "");
  const [view, setView] = useState(() => {
    const base = fromDateKey(initialKey || today);
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/availability")
      .then(async (response) => {
        if (!response.ok) throw new Error("unavailable");
        const body = await response.json() as { stays?: Array<{ checkInAt: string; checkOutAt: string }> };
        return (body.stays ?? []).map((stay) => ({
          checkInAt: new Date(stay.checkInAt),
          checkOutAt: new Date(stay.checkOutAt),
        }));
      })
      .catch(() => [] as StayWindow[])
      .then((nextStays) => {
        if (cancelled) return;
        setStays(nextStays);
        setAvailabilityReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/checkout/config")
      .then(async (response) => {
        if (!response.ok) return;
        const body = await response.json() as { depositPercent?: number };
        if (!cancelled && typeof body.depositPercent === "number") setDepositPercent(body.depositPercent);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  function clearSelection() {
    setStart("");
    setEnd("");
    updateBooking({ dates: [], checkInTime: "", checkOutTime: "", checkInAt: "", checkOutAt: "" });
  }

  function applySelection(startKey: string, endKey: string, preferredTime: string) {
    const days = daysBetween(startKey, endKey);
    const options = startTimesFor(startKey, days, now, stays);
    const time = options.includes(preferredTime)
      ? preferredTime
      : options.includes(DEFAULT_START_TIME) ? DEFAULT_START_TIME : options[0] ?? "";
    const dates = rentalDateKeys(startKey, days);
    const schedule = time ? calculateBookingSchedule(dates, time, "", now, stays) : null;
    setStart(startKey);
    setEnd(endKey);
    updateBooking({
      dates,
      checkInTime: time,
      checkOutTime: time ? checkOutTimeFor(time) : "",
      checkInAt: schedule?.checkInAt ?? "",
      checkOutAt: schedule?.checkOutAt ?? "",
    });
  }

  // Once real availability is known, restore a saved choice or drop one that no longer fits.
  useEffect(() => {
    if (!availabilityReady) return;
    const timer = window.setTimeout(() => {
      let startKey = start;
      let endKey = end;
      if (!startKey && booking.dates.length) {
        startKey = booking.dates[0];
        endKey = addDays(booking.dates[booking.dates.length - 1], 1);
      }
      if (!startKey) return;
      const days = daysBetween(startKey, endKey);
      if (days < 1 || !startTimesFor(startKey, days, now, stays).length) {
        clearSelection();
        return;
      }
      applySelection(startKey, endKey, booking.checkInTime);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availabilityReady]);

  const cells = useMemo(() => buildMonth(view.getFullYear(), view.getMonth()), [view]);
  const statuses = useMemo(() => {
    const map = new Map<string, DayStatus & { validEnd: boolean }>();
    for (const date of cells) {
      if (!date) continue;
      const key = toDateKey(date);
      const days = start ? daysBetween(start, key) : 0;
      const validEnd = Boolean(
        start && days >= 1 && days <= MAX_RENTAL_DAYS && startTimesFor(start, days, now, stays).length > 0,
      );
      map.set(key, { ...dayStatus(key, now, stays), validEnd });
    }
    return map;
  }, [cells, now, stays, start]);

  const days = start && end ? daysBetween(start, end) : 0;
  const dateKeys = start && days > 0 ? rentalDateKeys(start, days) : [];
  const timeOptions = start && days > 0 ? startTimesFor(start, days, now, stays) : [];
  const checkInTime = timeOptions.includes(booking.checkInTime) ? booking.checkInTime : "";
  const schedule = checkInTime ? calculateBookingSchedule(dateKeys, checkInTime, "", now, stays) : null;
  const pricing = calculateRentalPrice(dateKeys.map(fromDateKey));
  const depositCents = calculateDepositCents(pricing.total, depositPercent);
  const remainingCents = Math.max(0, pricing.total - depositCents);
  const checkoutLabel = end
    ? fromDateKey(end).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
    : "";

  function selectDate(date: Date) {
    const key = toDateKey(date);
    const status = statuses.get(key);
    if (!status) return;
    if (start && key === start) {
      clearSelection();
      return;
    }
    if (start && status.validEnd) {
      applySelection(start, key, booking.checkInTime);
      return;
    }
    if (status.canStart) applySelection(key, addDays(key, 1), booking.checkInTime);
  }

  function changeMonth(offset: number) {
    setView((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }

  function changeStartTime(value: string) {
    const nextSchedule = value ? calculateBookingSchedule(dateKeys, value, "", now, stays) : null;
    updateBooking({
      checkInTime: value,
      checkOutTime: value ? checkOutTimeFor(value) : "",
      checkInAt: nextSchedule?.checkInAt ?? "",
      checkOutAt: nextSchedule?.checkOutAt ?? "",
    });
  }

  function continueBooking() {
    if (!schedule) return;
    updateBooking({
      dates: dateKeys,
      checkInTime,
      checkOutTime: checkOutTimeFor(checkInTime),
      checkInAt: schedule.checkInAt,
      checkOutAt: schedule.checkOutAt,
    });
    router.push("/book/details");
  }

  const monthLabel = view.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <div className="container booking-layout">
      <section aria-labelledby="calendar-heading">
        <div className="calendar-head">
          <button className="icon-button" type="button" onClick={() => changeMonth(-1)} aria-label="Previous month">‹</button>
          <h1 id="calendar-heading">{monthLabel}</h1>
          <button className="icon-button" type="button" onClick={() => changeMonth(1)} aria-label="Next month">›</button>
        </div>
        <p className="placeholder-note">Pick your check-in day, then tap a later day to book more than one day. Check-out is 4 hours earlier than your check-in time on the last day, and never before 8 AM.</p>
        <div className="calendar-grid" role="grid" aria-label={`${monthLabel} rental calendar`}>
          {weekdays.map((day) => <div className="weekday" role="columnheader" key={day}>{day}</div>)}
          {cells.map((date, index) => {
            if (!date) return <div className="day-cell" role="gridcell" aria-disabled="true" key={`blank-${index}`} />;
            const key = toDateKey(date);
            const status = statuses.get(key)!;
            const inRange = Boolean(start && end && key >= start && key <= end);
            const isEnd = Boolean(end && key === end);
            const enabled = availabilityReady && (status.canStart || status.validEnd || key === start);
            const note = dayNote(status);
            const priceLabel = isEnd ? "Check-out" : status.kind === "booked" ? "Booked" : `$${getDailyRate(date) / 100}`;
            const classes = [
              "day-cell",
              `day-${status.kind}`,
              status.kind === "partial" && status.freeLater ? "day-late" : "",
              inRange ? "selected" : "",
              isEnd ? "day-checkout" : "",
            ].filter(Boolean).join(" ");
            return (
              <button
                className={classes}
                type="button"
                role="gridcell"
                aria-selected={inRange}
                aria-label={`${date.toLocaleDateString("en-US", { month: "long", day: "numeric" })}, ${priceLabel}${note && !isEnd && status.kind !== "booked" ? `, ${note}` : ""}${enabled ? "" : ", unavailable"}`}
                onClick={() => selectDate(date)}
                disabled={!enabled}
                key={key}
              >
                <span className="day-number">{date.getDate()}</span>
                <span className="day-price">{priceLabel}</span>
                {note && !isEnd && status.kind !== "booked" && <span className="day-note">{note}</span>}
              </button>
            );
          })}
        </div>
        <ul className="calendar-legend" aria-label="Calendar colours">
          <li><span className="legend-swatch legend-free" />Available</li>
          <li><span className="legend-swatch legend-partial" />Partly available (shows the time)</li>
          <li><span className="legend-swatch legend-booked" />Booked</li>
        </ul>
        <p className="placeholder-note">We keep 4 hours between rentals for cleaning and service.</p>
      </section>

      <aside className="summary-card" aria-live="polite">
        <div className="summary-content">
          {start && (
            <>
              <div className="field booking-time-field">
                <label htmlFor="check-in-time">Check-in time{checkoutLabel && checkInTime ? ` · check-out ${checkoutLabel} at ${formatClock(checkOutTimeFor(checkInTime))}` : ""}</label>
                <select className="input" id="check-in-time" value={checkInTime} required onChange={(event) => changeStartTime(event.target.value)}>
                  <option value="">Select a time</option>
                  {timeOptions.map((time) => <option value={time} key={time}>{formatClock(time)}</option>)}
                </select>
              </div>
              {schedule && <BookingScheduleSummary checkInAt={schedule.checkInAt} checkOutAt={schedule.checkOutAt} />}
              {schedule && <p className="placeholder-note">{days} {days === 1 ? "day" : "days"} · {stayHours(schedule.checkInAt, schedule.checkOutAt)} hours</p>}
              {!timeOptions.length && <p className="placeholder-note">No start time fits those dates. Choose different dates.</p>}
              <hr className="gold-rule" />
            </>
          )}
          {pricing.lineItems.length ? pricing.lineItems.map(({ date, amount }) => (
            <div className="summary-line" key={toDateKey(date)}>
              <p>{date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p>
              <p>{formatCurrency(amount)}</p>
            </div>
          )) : <p>Select your rental date{start ? "" : "s"} to see a total.</p>}
          <hr className="gold-rule" />
          <div className="summary-line"><p>Subtotal</p><p>{formatCurrency(pricing.subtotal)}</p></div>
          {pricing.discount > 0 && <div className="summary-line"><p>{pricing.lineItems.length}-day {pricing.discountRate * 100}% off</p><p>−{formatCurrency(pricing.discount)}</p></div>}
          <hr className="gold-rule" />
          <div className="summary-line summary-total"><p>Total</p><p>{formatCurrency(pricing.total)}</p></div>
          {pricing.total > 0 ? (
            <>
              <div className="due-today">
                <div className="summary-line"><p>Due today<span className="due-today-note">Just the {depositPercent}% deposit. No need to pay in full.</span></p><p>{formatCurrency(depositCents)}</p></div>
              </div>
              {remainingCents > 0 && <div className="summary-line"><p>Due after delivery and setup</p><p>{formatCurrency(remainingCents)}</p></div>}
            </>
          ) : (
            <p className="placeholder-note">Only a {depositPercent}% deposit is due today to reserve your date.</p>
          )}
          <button className="button" type="button" disabled={!schedule} onClick={continueBooking}>Continue</button>
          <p className="placeholder-note">Nothing is charged until the payment step. Card payments are processed securely by Stripe.</p>
          <p className="placeholder-note">Rental only. Delivery beyond 30 miles may add a $2 per mile one-way fee. Tax is not included unless listed.</p>
        </div>
      </aside>
    </div>
  );
}
