import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { bookingReadyForUse } from "@/lib/customer-agreement";
import { formatCurrency } from "@/lib/pricing";
import {
  PaymentBadge,
  StatusBadge,
  formatAdminDate,
  formatAdminDateTime,
} from "@/components/admin/admin-ui";
import { StatusActionForm } from "@/components/admin/status-action-form";
import {
  sendAgreementInviteAction,
  updateBookingStatusAction,
} from "@/app/admin/(protected)/bookings/actions";

type PriceSnapshot = Array<{ date: string; amountCents: number }>;

export default async function AdminBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      auditLogs: {
        orderBy: { createdAt: "desc" },
        include: { adminUser: { select: { username: true } } },
      },
    },
  });
  if (!booking) notFound();

  const priceSnapshot = booking.perDayPriceSnapshot as PriceSnapshot;
  const selectedRange = booking.selectedDates
    .map(formatAdminDate)
    .join(booking.selectedDates.length > 1 ? " – " : "");
  const mapsQuery = encodeURIComponent(
    `${booking.deliveryAddress}, ${booking.city}, ${booking.state} ${booking.postalCode}`,
  );
  const approve = updateBookingStatusAction.bind(null, booking.id, "APPROVE");
  const reject = updateBookingStatusAction.bind(null, booking.id, "REJECT");
  const markDelivered = updateBookingStatusAction.bind(null, booking.id, "MARK_DELIVERED");
  const markPickedUp = updateBookingStatusAction.bind(null, booking.id, "MARK_PICKED_UP");
  const cancel = updateBookingStatusAction.bind(null, booking.id, "CANCEL");
  const sendAgreement = sendAgreementInviteAction.bind(null, booking.id);
  const closed = booking.status === "COMPLETED" || booking.status === "CANCELED" || booking.status === "REJECTED";
  const readyForUse = bookingReadyForUse({
    paymentStatus: booking.paymentStatus,
    agreementAccepted: booking.agreementAccepted,
  });

  return (
    <>
      <div className="admin-detail-heading">
        <Link href="/admin/bookings" aria-label="Back to bookings">‹</Link>
        <h1>Booking #{booking.reference}</h1>
        <StatusBadge status={booking.status} />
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
          {priceSnapshot.map((line) => <span key={line.date}>{formatAdminDate(new Date(`${line.date}T12:00:00-05:00`))} {formatCurrency(line.amountCents)}</span>)}
        </div>
        <p><strong>Subtotal {formatCurrency(booking.subtotalCents)}</strong> · Multi-day discount −{formatCurrency(booking.discountCents)}{booking.promoCode ? <> · Promo {booking.promoCode} −{formatCurrency(booking.promoDiscountCents)}</> : null} · <strong>Total {formatCurrency(booking.totalCents)}</strong></p>
        <p><span className="admin-label">Stripe</span> <PaymentBadge status={booking.paymentStatus} /> {booking.stripeReference && <> · <code>{booking.stripeReference}</code></>}</p>
      </section>

      <section className="admin-panel">
        <h2>Agreement Acceptance</h2>
        <p>
          <span className="admin-label">Accepted</span>{" "}
          {booking.agreementAccepted ? "Yes" : "No"}
        </p>
        <p>
          <span className="admin-label">Ready for use</span>{" "}
          {readyForUse ? "Yes — payment and agreement on file" : "No — needs payment and/or agreement"}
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
        <h2>Status &amp; actions</h2>
        <ol className="admin-status-path">
          <li className={booking.status === "PENDING_REVIEW" ? "current" : booking.status !== "REJECTED" && booking.status !== "CANCELED" ? "done" : ""}>Pending review</li>
          <li className={["CONFIRMED", "AWAITING_DELIVERY"].includes(booking.status) ? "current" : ["ACTIVE_ON_SITE", "COMPLETED"].includes(booking.status) ? "done" : ""}>Confirmed</li>
          <li className={booking.status === "ACTIVE_ON_SITE" ? "current" : booking.status === "COMPLETED" ? "done" : ""}>Active on site</li>
          <li className={booking.status === "COMPLETED" ? "current" : ""}>Mark picked up</li>
        </ol>
        <div className="admin-action-row">
          <a className="button" href={`mailto:${booking.email}`}>Message customer</a>
          {booking.status === "PENDING_REVIEW" && <StatusActionForm action={approve} label="Approve" />}
          {booking.status === "PENDING_REVIEW" && <StatusActionForm action={reject} label="Reject" destructive confirmMessage="Reject this booking request? The customer will be emailed." />}
          {["CONFIRMED", "AWAITING_DELIVERY"].includes(booking.status) && <StatusActionForm action={markDelivered} label="Mark delivered" />}
          {booking.status === "ACTIVE_ON_SITE" && <StatusActionForm action={markPickedUp} label="Mark picked up" />}
          {!closed && <StatusActionForm action={cancel} label="Cancel" destructive />}
        </div>
      </section>

      <section className="admin-panel admin-audit">
        <h2>Audit log</h2>
        {booking.auditLogs.length ? booking.auditLogs.map((entry) => (
          <p key={entry.id}>{formatAdminDateTime(entry.createdAt)} · {entry.adminUser.username} changed {entry.previousStatus.toLowerCase().replaceAll("_", " ")} to {entry.newStatus.toLowerCase().replaceAll("_", " ")}.</p>
        )) : <p className="admin-empty">No status changes recorded yet.</p>}
      </section>
    </>
  );
}
