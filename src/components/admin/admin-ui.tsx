import Link from "next/link";
import type { BookingStatus, PaymentStatus } from "@/generated/prisma/enums";
import { getAdminStatusLabel } from "@/lib/booking-status";
import {
  describeAdminPaymentAmounts,
  inferPaymentAmountsFromBooking,
  paymentStatusLabel,
  type LedgerLike,
  summarizePaymentState,
} from "@/lib/payment-math";
import { formatCurrency } from "@/lib/pricing";

export function StatusBadge({ status }: { status: BookingStatus }) {
  const label = getAdminStatusLabel(status) || String(status || "unknown");
  const cls = status ? String(status).toLowerCase() : "unknown";
  return <span className={`admin-status status-${cls}`}>● {label}</span>;
}

export function PaymentBadge({ status }: { status: PaymentStatus | string | null | undefined }) {
  const safe = (status && String(status)) || "PENDING";
  return (
    <span className={`admin-payment payment-${safe.toLowerCase()}`}>
      {paymentStatusLabel(safe)}
    </span>
  );
}

export function formatAdminDateTime(date: Date) {
  try {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  } catch {
    return "—";
  }
}

export function formatAdminDate(date: Date) {
  try {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  } catch {
    return "—";
  }
}

export function AdminMonthCalendar({
  year,
  month,
  bookings,
}: {
  year: number;
  month: number;
  bookings: Array<{
    id: string;
    customerName: string;
    selectedDates: Date[];
    status: BookingStatus;
  }>;
}) {
  const firstDay = new Date(year, month, 1).getDay();
  const dayCount = new Date(year, month + 1, 0).getDate();
  const bookedDays = new Map<number, { id: string; initials: string; canceled: boolean }>();
  bookings.forEach((booking) => {
    booking.selectedDates.forEach((date) => {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        year: "numeric",
        month: "numeric",
        day: "numeric",
      }).formatToParts(date);
      const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
      if (get("year") === year && get("month") === month + 1) {
        bookedDays.set(get("day"), {
          id: booking.id,
          initials: booking.customerName.split(/\s+/).map((name) => name[0]).slice(0, 2).join("").toUpperCase(),
          canceled: booking.status === "CANCELED" || booking.status === "REJECTED",
        });
      }
    });
  });

  return (
    <section className="admin-calendar-card" aria-label={`${new Date(year, month).toLocaleDateString("en-US", { month: "long", year: "numeric" })} booking calendar`}>
      <h2>{new Date(year, month).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2>
      <div className="admin-calendar-grid">
        {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => <span className="calendar-weekday" key={`${day}-${index}`}>{day}</span>)}
        {Array.from({ length: firstDay }, (_, index) => <span key={`blank-${index}`} />)}
        {Array.from({ length: dayCount }, (_, index) => {
          const day = index + 1;
          const booking = bookedDays.get(day);
          return booking ? (
            <Link className={booking.canceled ? "calendar-booked canceled" : "calendar-booked"} href={`/admin/bookings/${booking.id}`} key={day}>
              <strong>{day}</strong><small>{booking.initials}</small>
            </Link>
          ) : <span className="calendar-day" key={day}>{day}</span>;
        })}
      </div>
    </section>
  );
}

export function BookingPrice({ cents }: { cents: number }) {
  return <>{formatCurrency(cents)}</>;
}

/** Compact money line for admin lists — received / remaining / total (not total-as-paid). */
export function AdminPaymentMoney({
  paymentStatus,
  totalCents,
  depositCents,
  netPaidCents,
  remainingCents,
  records,
  bookingStatus,
  compact = false,
}: {
  paymentStatus: PaymentStatus | string;
  totalCents: number;
  depositCents: number;
  netPaidCents?: number;
  remainingCents?: number;
  records?: LedgerLike[];
  bookingStatus?: string;
  compact?: boolean;
}) {
  const amounts = records && bookingStatus
    ? (() => {
        const summary = summarizePaymentState({
          totalCents,
          depositCents,
          records,
          bookingStatus,
          legacyPaymentStatus: paymentStatus,
        });
        return describeAdminPaymentAmounts({
          totalCents,
          depositCents,
          netPaidCents: summary.netPaidCents,
          remainingCents: summary.remainingCents,
        });
      })()
    : netPaidCents !== undefined && remainingCents !== undefined
      ? describeAdminPaymentAmounts({
          totalCents,
          depositCents,
          netPaidCents,
          remainingCents,
        })
      : inferPaymentAmountsFromBooking({
          totalCents,
          depositCents,
          paymentStatus,
        });

  const received = formatCurrency(amounts.netPaidCents);
  const remaining = formatCurrency(amounts.remainingCents);
  const total = formatCurrency(amounts.totalCents);

  if (amounts.unpaid) {
    return (
      <span className="admin-payment-money" title={`Nothing received yet · ${total} total`}>
        {compact ? `${total} due` : `Nothing received · ${total} total`}
      </span>
    );
  }

  if (!amounts.hasBalanceDue) {
    return (
      <span className="admin-payment-money" title={`${received} paid · ${total} total`}>
        {compact ? `${received} paid` : `${received} paid · ${total} total`}
      </span>
    );
  }

  return (
    <span
      className="admin-payment-money"
      title={`${received} received · ${remaining} remaining · ${total} total`}
    >
      {compact
        ? `${received} · ${remaining} left`
        : `${received} received · ${remaining} left · ${total} total`}
    </span>
  );
}
