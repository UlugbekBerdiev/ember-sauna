import { requireAdmin } from "@/lib/admin-session";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { bookingReadyForUse } from "@/lib/customer-agreement";
import { formatCurrency } from "@/lib/pricing";
import {
  AdminPaymentMoney,
  PaymentBadge,
  StatusBadge,
  formatAdminDate,
  formatAdminDateTime,
} from "@/components/admin/admin-ui";
import { BookingPaymentPanel } from "@/components/admin/booking-payment-panel";
import { StatusActionForm } from "@/components/admin/status-action-form";
import {
  sendAgreementInviteAction,
  updateBookingStatusAction,
} from "@/app/admin/(protected)/bookings/actions";
import { deliveryWorkflowSteps } from "@/lib/booking-status";
import {
  formatAdminPriceSnapshotDate,
  normalizeAdminPriceSnapshot,
} from "@/lib/admin-price-snapshot";
import { summarizePaymentState } from "@/lib/payment-math";
import { ensureDatabase } from "@/lib/ensure-database";
import { getAppPaymentSettings } from "@/lib/payment-settings";

export const dynamic = "force-dynamic";

export default async function AdminBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  // Prefer schema repairs before PaymentRecord include; never blank the page if
  // ensureDatabase fails (layout/session path usually already ran it).
  try {
    await ensureDatabase();
  } catch (error) {
    console.error("[admin-booking-detail] ensureDatabase failed", error);
  }

  let booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      auditLogs: {
        orderBy: { createdAt: "desc" },
        include: { adminUser: { select: { username: true } } },
      },
      payments: {
        orderBy: { createdAt: "asc" },
        include: { recordedByAdmin: { select: { username: true } } },
      },
    },
  }).catch(async (error: unknown) => {
    console.error("[admin-booking-detail] payments include failed; retrying without ledger", error);
    return prisma.booking.findUnique({
      where: { id },
      include: {
        auditLogs: {
          orderBy: { createdAt: "desc" },
          include: { adminUser: { select: { username: true } } },
        },
      },
    }).then((row) => (row ? { ...row, payments: [] } : null));
  });
  if (!booking) notFound();

  let paymentMode: "test" | "live" | null = null;
  try {
    const settings = await getAppPaymentSettings();
    paymentMode = settings.paymentMode;
  } catch (error) {
    console.error("[admin-booking-detail] payment settings unavailable", error);
  }

  const paymentSummary = summarizePaymentState({
    totalCents: booking.totalCents,
    depositCents: booking.depositCents,
    records: booking.payments ?? [],
    bookingStatus: booking.status,
    legacyPaymentStatus: booking.paymentStatus,
  });

  const priceSnapshot = normalizeAdminPriceSnapshot(booking.perDayPriceSnapshot);
  const selectedRange = booking.selectedDates
    .map(formatAdminDate)
    .join(booking.selectedDates.length > 1 ? " – " : "");
  const mapsQuery = encodeURIComponent(
    `${booking.deliveryAddress}, ${booking.city}, ${booking.state} ${booking.postalCode}`,
  );
  const approve = updateBookingStatusAction.bind(null, booking.id, "APPROVE");
  const reject = updateBookingStatusAction.bind(null, booking.id, "REJECT");
  const scheduleDelivery = updateBookingStatusAction.bind(null, booking.id, "SCHEDULE_DELIVERY");
  const markOut = updateBookingStatusAction.bind(null, booking.id, "MARK_OUT_FOR_DELIVERY");
  const markDelivered = updateBookingStatusAction.bind(null, booking.id, "MARK_DELIVERED");
  const markPickedUp = updateBookingStatusAction.bind(null, booking.id, "MARK_PICKED_UP");
  const cancel = updateBookingStatusAction.bind(null, booking.id, "CANCEL");
  const sendAgreement = sendAgreementInviteAction.bind(null, booking.id);
  const closed = booking.status === "COMPLETED" || booking.status === "CANCELED" || booking.status === "REJECTED";
  const readyForUse = bookingReadyForUse({
    paymentStatus: booking.paymentStatus,
    agreementAccepted: booking.agreementAccepted,
  });
  const workflow = deliveryWorkflowSteps(booking.status);
  const depositCents = booking.depositCents || paymentSummary.paidCents;

  return (
    <>
      <div className="admin-detail-heading">
        <Link href="/admin/bookings" aria-label="Back to bookings">‹</Link>
        <h1>Booking #{booking.reference}</h1>
        <StatusBadge status={booking.status} />
        {paymentMode === "test" && <span className="admin-payment payment-pending">TEST MODE</span>}
      </div>

      <div className="admin-detail-grid">
        <section className="admin-panel">
          <h2>Customer</h2>
          <strong className="admin-detail-name">{booking.customerName}</strong>
          <p><span className="admin-label">Phone</span> <a href={`tel:${booking.phone.replace(/\D/g, "")}`}>{booking.phone} · tap to call</a></p>
          <p><span className="admin-label">Email</span> <a href={`mailto:${booking.email}`}>{booking.email}</a></p>
        </section>
        <section className="admin-panel">
          <h2>Delivery</h2>
          <address>{booking.deliveryAddress}<br />{booking.city}, {booking.state} {booking.postalCode}</address>
          <a className="admin-gold-link" href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`} target="_blank" rel="noreferrer">Open in Maps ↗</a>
          {booking.deliveryNotes && <p><span className="admin-label">Notes</span> {booking.deliveryNotes}</p>}
        </section>
      </div>

      <section className="admin-panel admin-schedule-panel">
        <h2>Rental schedule</h2>
        <p><span className="admin-label">Selected days</span> {selectedRange} · {booking.durationDays} {booking.durationDays === 1 ? "day" : "days"}</p>
        <div className="admin-time-grid">
          <div><span>Check-in</span><strong>{formatAdminDateTime(booking.checkInAt)}</strong></div>
          <div><span>Check-out</span><strong>{formatAdminDateTime(booking.checkOutAt)}</strong></div>
        </div>
        <p className="placeholder-note">The customer chooses both times. A one-day rental checks out the next day. A longer rental checks out on the last selected day.</p>
        <div className="admin-price-lines">
          {priceSnapshot.map((line) => (
            <span key={line.date}>
              {formatAdminPriceSnapshotDate(line.date)} {formatCurrency(line.amountCents)}
            </span>
          ))}
        </div>
        <p><strong>Subtotal {formatCurrency(booking.subtotalCents)}</strong> · Multi-day discount −{formatCurrency(booking.discountCents)}{booking.promoCode ? <> · Promo {booking.promoCode} −{formatCurrency(booking.promoDiscountCents)}</> : null} · <strong>Total {formatCurrency(booking.totalCents)}</strong></p>
        <p>
          <span className="admin-label">Payment</span> <PaymentBadge status={booking.paymentStatus} />{" "}
          <AdminPaymentMoney
            paymentStatus={booking.paymentStatus}
            totalCents={booking.totalCents}
            depositCents={depositCents}
            netPaidCents={paymentSummary.netPaidCents}
            remainingCents={paymentSummary.remainingCents}
          />
        </p>
      </section>

      <BookingPaymentPanel
        bookingId={booking.id}
        paymentStatus={booking.paymentStatus}
        totalCents={booking.totalCents}
        depositCents={depositCents}
        depositPercent={booking.depositPercentSnapshot}
        paidCents={paymentSummary.netPaidCents}
        remainingCents={paymentSummary.remainingCents}
        payments={booking.payments ?? []}
        stripeReference={booking.stripeReference}
      />

      <section className="admin-panel">
        <h2>Agreement Acceptance</h2>
        <p>
          <span className="admin-label">Accepted</span>{" "}
          {booking.agreementAccepted ? "Yes" : "No"}
        </p>
        <p>
          <span className="admin-label">Ready for use</span>{" "}
          {readyForUse ? "Yes — deposit/payment and agreement on file" : "No — needs payment and/or agreement"}
        </p>
        {booking.agreementAccepted ? (
          <>
            <p><span className="admin-label">Version</span> {booking.agreementVersion}</p>
            <p>
              <span className="admin-label">Accepted at (UTC)</span>{" "}
              {booking.agreementAcceptedAt ? booking.agreementAcceptedAt.toISOString() : "—"}
            </p>
            <p><span className="admin-label">Name</span> {booking.customerName}</p>
            <p><span className="admin-label">Email</span> {booking.email}</p>
            <p><span className="admin-label">Title</span> {booking.agreementTitle}</p>
            <div className="admin-action-row">
              <Link className="button" href={`/admin/bookings/${booking.id}/agreement`}>
                View Accepted Agreement
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="placeholder-note">
              For manual bookings, send the electronic agreement link. The customer must accept before
              the booking is ready for use (payment + acceptance both required).
            </p>
            {booking.agreementInviteToken ? (
              <p>
                <span className="admin-label">Invite link</span>{" "}
                <code>/agreement/invite/{booking.agreementInviteToken}</code>
              </p>
            ) : null}
            <div className="admin-action-row">
              <StatusActionForm action={sendAgreement} label="Send Customer Agreement" />
            </div>
          </>
        )}
      </section>

      <section className="admin-panel admin-status-panel">
        <h2>Delivery workflow</h2>
        <ol className="admin-status-path">
          {workflow.map((step) => (
            <li key={step.id} className={step.current ? "current" : step.done ? "done" : ""}>
              {step.label}
            </li>
          ))}
        </ol>
        {paymentSummary.remainingCents > 0 && ["DELIVERED_SETUP_COMPLETED", "ACTIVE_ON_SITE"].includes(booking.status) && (
          <p className="placeholder-note">
            Balance due {formatCurrency(paymentSummary.remainingCents)} — delivery does not mark the booking paid.
          </p>
        )}
        <div className="admin-action-row">
          <a className="button" href={`mailto:${booking.email}`}>Message customer</a>
          {booking.status === "PENDING_REVIEW" && <StatusActionForm action={approve} label="Approve" />}
          {booking.status === "PENDING_REVIEW" && <StatusActionForm action={reject} label="Reject" destructive confirmMessage="Reject this booking request? The customer will be emailed." />}
          {["CONFIRMED", "AWAITING_DELIVERY"].includes(booking.status) && (
            <StatusActionForm action={scheduleDelivery} label="Schedule delivery" />
          )}
          {["CONFIRMED", "AWAITING_DELIVERY", "SCHEDULED_FOR_DELIVERY"].includes(booking.status) && (
            <StatusActionForm action={markOut} label="Out for delivery" />
          )}
          {["CONFIRMED", "AWAITING_DELIVERY", "SCHEDULED_FOR_DELIVERY", "OUT_FOR_DELIVERY"].includes(booking.status) && (
            <StatusActionForm action={markDelivered} label="Mark delivered/setup" />
          )}
          {["DELIVERED_SETUP_COMPLETED", "ACTIVE_ON_SITE"].includes(booking.status) && (
            <StatusActionForm action={markPickedUp} label="Mark rental completed" />
          )}
          {!closed && <StatusActionForm action={cancel} label="Cancel" destructive />}
        </div>
      </section>

      <section className="admin-panel admin-audit">
        <h2>Audit log</h2>
        {booking.auditLogs.length ? booking.auditLogs.map((entry) => (
          <p key={entry.id}>
            {formatAdminDateTime(entry.createdAt)} · {entry.adminUser?.username ?? "admin"} changed{" "}
            {entry.previousStatus.toLowerCase().replaceAll("_", " ")} to{" "}
            {entry.newStatus.toLowerCase().replaceAll("_", " ")}.
          </p>
        )) : <p className="admin-empty">No status changes recorded yet.</p>}
      </section>
    </>
  );
}
