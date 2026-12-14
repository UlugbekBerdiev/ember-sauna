"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BookingScheduleSummary } from "@/components/booking-schedule-summary";
import { billableDateKeys, calculateRentalPrice, formatCurrency, fromDateKey, getDailyRate, stayLengthNote, toDateKey } from "@/lib/pricing";
import { useBooking } from "@/lib/booking-store";
import { calculateDepositCents, DEFAULT_DEPOSIT_PERCENT } from "@/lib/payment-math";
import {
  businessDateKey,
  calculateBookingSchedule,
  checkoutDateKey,
  checkInOptionsForSelection,
  checkOutOptionsForSelection,
  DEFAULT_CHECK_IN_TIME,
  defaultCheckOutTime,
  defaultStaySchedule,
  formatClock,
  isBookingDateSelectable,
  isDateOccupied,
  type StayWindow,
} from "@/lib/booking-time";

function pickDefaultCheckIn(options: string[]) {
  if (options.includes(DEFAULT_CHECK_IN_TIME)) return DEFAULT_CHECK_IN_TIME;
  return "";
}

function pickDefaultCheckOut(dateKeys: string[], checkInTime: string, options: string[]) {
  if (!checkInTime || !options.length) return "";
  const preferred = defaultCheckOutTime(checkInTime, dateKeys.length);
  if (options.includes(preferred)) return preferred;
  return options.at(-1) ?? "";
}

const weekdays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

function buildMonth(year: number, month: number) {
  const count = new Date(year, month + 1, 0).getDate();
  const leading = new Date(year, month, 1).getDay();
  return [...Array(leading).fill(null), ...Array.from({ length: count }, (_, index) => new Date(year, month, index + 1))];
}

function datesBetween(start: Date, end: Date) {
  const first = start < end ? start : end;
  const last = start < end ? end : start;
  const dates: Date[] = [];
  const cursor = new Date(first);
  while (cursor <= last) {
    dates.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

export function BookingCalendar() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { booking, updateBooking } = useBooking();
  const now = useMemo(() => new Date(), []);
  const [stays, setStays] = useState<StayWindow[]>([]);
  const [availabilityReady, setAvailabilityReady] = useState(false);
  const [depositPercent, setDepositPercent] = useState(DEFAULT_DEPOSIT_PERCENT);
  const initial = searchParams.get("date");
  const hasValidInitial = Boolean(
    initial &&
    /^\d{4}-\d{2}-\d{2}$/.test(initial) &&
    isBookingDateSelectable(initial, now, stays),
  );
  const initialDate = hasValidInitial ? fromDateKey(initial!) : now;
  const [view, setView] = useState(() => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1));
  const [selected, setSelected] = useState<Date[]>(() => hasValidInitial ? [initialDate] : []);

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

  useEffect(() => {
    if (!booking.dates.length || selected.length) return;
    const validDates = booking.dates.filter((dateKey) => isBookingDateSelectable(dateKey, now, stays));
    if (!validDates.length) return;
    const timer = window.setTimeout(() => setSelected(validDates.map(fromDateKey)), 0);
    return () => window.clearTimeout(timer);
  }, [booking.dates, now, selected.length, stays]);

  useEffect(() => {
    if (!availabilityReady) return;
    const timer = window.setTimeout(() => {
      setSelected((current) => current.filter((date) => isBookingDateSelectable(toDateKey(date), now, stays)));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [availabilityReady, now, stays]);

  const cells = useMemo(() => buildMonth(view.getFullYear(), view.getMonth()), [view]);
  const dayFlags = useMemo(() => {
    const flags = new Map<string, { occupied: boolean; canStart: boolean; canExtend: boolean }>();
    const anchor = selected.length === 1 ? selected[0] : null;
    const anchorKey = anchor ? toDateKey(anchor) : "";
    for (const date of cells) {
      if (!date) continue;
      const dateKey = toDateKey(date);
      const canExtend = Boolean(
        anchor
        && dateKey !== anchorKey
        && checkInOptionsForSelection(datesBetween(anchor, date).map(toDateKey), now, stays).length > 0,
      );
      flags.set(dateKey, {
        occupied: isDateOccupied(dateKey, stays),
        canStart: checkInOptionsForSelection([dateKey], now, stays).length > 0,
        canExtend,
      });
    }
    return flags;
  }, [cells, now, selected, stays]);
  const selectedKeys = new Set(selected.map(toDateKey));
  const selectedDateKeys = selected.map(toDateKey);
  const availableCheckInOptions = selectedDateKeys.length
    ? checkInOptionsForSelection(selectedDateKeys, now, stays)
    : [];
  const checkInTime = availableCheckInOptions.includes(booking.checkInTime) ? booking.checkInTime : "";
  const availableCheckOutOptions = checkInTime
    ? checkOutOptionsForSelection(selectedDateKeys, checkInTime, now, stays)
    : [];
  const checkOutTime = availableCheckOutOptions.includes(booking.checkOutTime) ? booking.checkOutTime : "";
  const schedule = checkInTime && checkOutTime
    ? calculateBookingSchedule(selectedDateKeys, checkInTime, checkOutTime, now, stays)
    : null;
  const pricedSchedule = schedule ?? defaultStaySchedule(selectedDateKeys, checkInTime);
  const billedKeys = pricedSchedule
    ? billableDateKeys(selectedDateKeys, pricedSchedule.checkInAt, pricedSchedule.checkOutAt)
    : [];
  const pricing = calculateRentalPrice(billedKeys.map(fromDateKey));
  const lengthNote = stayLengthNote(selected.length, billedKeys.length);
  const depositCents = calculateDepositCents(pricing.total, depositPercent);
  const remainingCents = Math.max(0, pricing.total - depositCents);
  const checkoutKey = checkoutDateKey(selectedDateKeys);
  const checkoutLabel = checkoutKey
    ? fromDateKey(checkoutKey).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
    : "";

  function selectDate(date: Date) {
    let next: Date[];
    if (selected.length === 0 || selected.length > 1) next = [date];
    else if (toDateKey(selected[0]) === toDateKey(date)) next = [];
    else next = datesBetween(selected[0], date);
    const nextDateKeys = next.map(toDateKey);
    const nextOptions = nextDateKeys.length
      ? checkInOptionsForSelection(nextDateKeys, now, stays)
      : [];
    if (nextDateKeys.length && !nextOptions.length) return;
    setSelected(next);
    const nextCheckIn = pickDefaultCheckIn(nextOptions);
    const nextCheckOutOptions = nextCheckIn
      ? checkOutOptionsForSelection(nextDateKeys, nextCheckIn, now, stays)
      : [];
    const nextCheckOut = pickDefaultCheckOut(nextDateKeys, nextCheckIn, nextCheckOutOptions);
    const nextSchedule = nextCheckIn && nextCheckOut
      ? calculateBookingSchedule(nextDateKeys, nextCheckIn, nextCheckOut, now, stays)
      : null;
    updateBooking({
      dates: nextDateKeys,
      checkInTime: nextCheckIn,
      checkOutTime: nextCheckOut,
      checkInAt: nextSchedule?.checkInAt ?? "",
      checkOutAt: nextSchedule?.checkOutAt ?? "",
    });
  }

  function changeMonth(offset: number) {
    setView((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  }

  function changeCheckInTime(value: string) {
    const options = value ? checkOutOptionsForSelection(selectedDateKeys, value, now, stays) : [];
    const oneDay = selectedDateKeys.length === 1;
    const nextCheckOut = !value
      ? ""
      : oneDay
        ? pickDefaultCheckOut(selectedDateKeys, value, options)
        : options.includes(checkOutTime)
          ? checkOutTime
          : pickDefaultCheckOut(selectedDateKeys, value, options);
    const nextSchedule = value && nextCheckOut
      ? calculateBookingSchedule(selectedDateKeys, value, nextCheckOut, now, stays)
      : null;
    updateBooking({
      checkInTime: value,
      checkOutTime: nextCheckOut,
      checkInAt: nextSchedule?.checkInAt ?? "",
      checkOutAt: nextSchedule?.checkOutAt ?? "",
    });
  }

  function changeCheckOutTime(value: string) {
    const nextSchedule = checkInTime && value
      ? calculateBookingSchedule(selectedDateKeys, checkInTime, value, now, stays)
      : null;
    updateBooking({
      checkInTime,
      checkOutTime: value,
      checkInAt: nextSchedule?.checkInAt ?? "",
      checkOutAt: nextSchedule?.checkOutAt ?? "",
    });
  }

  function continueBooking() {
    if (!schedule) return;
    updateBooking({
      dates: selectedDateKeys,
      checkInTime,
      checkOutTime,
      checkInAt: schedule.checkInAt,
      checkOutAt: schedule.checkOutAt,
    });
    router.push("/book/details");
  }

  return (
    <div className="container booking-layout">
      <section aria-labelledby="calendar-heading">
        <div className="calendar-head">
          <button className="icon-button" type="button" onClick={() => changeMonth(-1)} aria-label="Previous month">‹</button>
          <h1 id="calendar-heading">{view.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h1>
          <button className="icon-button" type="button" onClick={() => changeMonth(1)} aria-label="Next month">›</button>
        </div>
        <p className="placeholder-note">Select a start and end date. Booked days are closed. A day is also closed when the sauna would still be out the next morning.</p>
        <div className="calendar-grid" role="grid" aria-label={`${view.toLocaleDateString("en-US", { month: "long", year: "numeric" })} rental calendar`}>
          {weekdays.map((day) => <div className="weekday" role="columnheader" key={day}>{day}</div>)}
          {cells.map((date, index) => {
            if (!date) return <div className="day-cell" role="gridcell" aria-disabled="true" key={`blank-${index}`} />;
            const dateKey = toDateKey(date);
            const flags = dayFlags.get(dateKey);
            const occupied = flags?.occupied ?? false;
            const canStart = flags?.canStart ?? false;
            const canExtend = flags?.canExtend ?? false;
            const selectable = availabilityReady && !occupied && (selectedKeys.has(dateKey) || canStart || canExtend);
            const closed = availabilityReady && !occupied && dateKey >= businessDateKey(now) && !canStart && !selectedKeys.has(dateKey);
            const priceLabel = occupied ? "Booked" : closed ? "Closed" : formatCurrency(getDailyRate(date));
            return (
              <button
                className={`day-cell ${selectedKeys.has(dateKey) ? "selected" : ""} ${occupied || closed ? "booked" : ""}`}
                type="button"
                role="gridcell"
                aria-selected={selectedKeys.has(dateKey)}
                aria-label={`${date.toLocaleDateString("en-US", { month: "long", day: "numeric" })}, ${priceLabel}${selectable ? "" : ", unavailable"}`}
                onClick={() => selectDate(date)}
                disabled={!selectable}
                key={dateKey}
              >
                <span className="day-number">{date.getDate()}</span>
                <span className="day-price">{priceLabel}</span>
              </button>
            );
          })}
        </div>
      </section>

      <aside className="summary-card" aria-live="polite">
        <div className="summary-content">
          {selected.length > 0 && (
            <>
              <div className="field booking-time-field">
                <label htmlFor="check-in-time">Check-in time</label>
                <select className="input" id="check-in-time" value={checkInTime} required onChange={(event) => changeCheckInTime(event.target.value)}>
                  <option value="">Select a time</option>
                  {availableCheckInOptions.map((time) => <option value={time} key={time}>{formatClock(time)}</option>)}
                </select>
              </div>
              <div className="field booking-time-field">
                <label htmlFor="check-out-time">Check-out time{checkoutLabel ? ` · ${checkoutLabel}` : ""}</label>
                <select className="input" id="check-out-time" value={checkOutTime} required disabled={!checkInTime} onChange={(event) => changeCheckOutTime(event.target.value)}>
                  <option value="">Select a time</option>
                  {availableCheckOutOptions.map((time) => <option value={time} key={time}>{formatClock(time)}</option>)}
                </select>
              </div>
              {schedule && (
                <BookingScheduleSummary checkInAt={schedule.checkInAt} checkOutAt={schedule.checkOutAt} />
              )}
              {availableCheckInOptions.length > 0 && !schedule && (
                <p className="placeholder-note">Choose a check-in time and a check-out time.</p>
              )}
              {!availableCheckInOptions.length && (
                <p className="placeholder-note">That check-in is too close to another pickup. Choose another day.</p>
              )}
              <hr className="gold-rule" />
            </>
          )}
          {pricing.lineItems.length ? pricing.lineItems.map(({ date, amount }) => (
            <div className="summary-line" key={toDateKey(date)}>
              <p>{date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</p>
              <p>{formatCurrency(amount)}</p>
            </div>
          )) : <p>Select your rental date{selected.length === 0 ? "s" : ""} to see a total.</p>}
          {lengthNote && <p className="placeholder-note">{lengthNote}</p>}
          <hr className="gold-rule" />
          <div className="summary-line"><p>Subtotal</p><p>{formatCurrency(pricing.subtotal)}</p></div>
          {pricing.discount > 0 && <div className="summary-line"><p>{pricing.lineItems.length}-day {pricing.discountRate * 100}% off</p><p>−{formatCurrency(pricing.discount)}</p></div>}
          <hr className="gold-rule" />
          <div className="summary-line summary-total"><p>Total</p><p>{formatCurrency(pricing.total)}</p></div>
          {pricing.total > 0 ? (
            <>
              <div className="due-today">
                <div className="summary-line"><p>Due today<span className="due-today-note">{depositPercent}% deposit</span></p><p>{formatCurrency(depositCents)}</p></div>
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
