import { requireAdmin } from "@/lib/admin-session";
import Link from "next/link";
import { prisma } from "@/lib/db";
import {
  AdminPaymentMoney,
  PaymentBadge,
  formatAdminDateTime,
} from "@/components/admin/admin-ui";
import { getAppPaymentSettings } from "@/lib/payment-settings";
import {
  updateDepositPercentAction,
  updatePaymentModeAction,
} from "@/app/admin/(protected)/payments/settings-actions";

export const metadata = { title: "Payments" };

export default async function AdminPaymentsPage() {
  await requireAdmin();
  const settings = await getAppPaymentSettings();
  const bookings = await prisma.booking.findMany({
    where: {
      paymentStatus: {
        in: [
          "PAID",
          "FULLY_PAID",
          "DEPOSIT_PAID",
          "BALANCE_DUE",
          "PARTIALLY_PAID",
          "PARTIALLY_REFUNDED",
          "REFUNDED",
        ],
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">Operations</p>
          <h1>Payments</h1>
        </div>
        <span>
          {bookings.length} bookings ·{" "}
          {settings.paymentMode === "test" ? "TEST MODE" : "LIVE MODE"}
        </span>
      </div>

      <section className="admin-panel">
        <h2>Payment settings</h2>
        <p className="placeholder-note">
          Stripe TEST MODE is mandatory until Ulugbek explicitly activates live keys and webhooks.
          Never commit secret keys. Publishable keys may be public; secret keys stay server-only.
        </p>
        <form action={updateDepositPercentAction} className="admin-inline-form">
          <label>
            Deposit percent
            <input
              name="depositPercent"
              type="number"
              min={1}
              max={100}
              defaultValue={settings.depositPercent}
              required
            />
          </label>
          <button className="button" type="submit">Save deposit %</button>
        </form>
        <form action={updatePaymentModeAction} className="admin-inline-form" style={{ marginTop: "1rem" }}>
          <label>
            Payment mode
            <select name="paymentMode" defaultValue={settings.paymentMode}>
              <option value="test">test</option>
              <option value="live">live (do not enable without approval)</option>
            </select>
          </label>
          <button className="button" type="submit">Save mode</button>
        </form>
      </section>

      <section className="admin-panel admin-booking-list">
        {bookings.map((booking) => (
          <Link className="admin-booking-list-row" href={`/admin/bookings/${booking.id}`} key={booking.id}>
            <div><span className="eyebrow">{booking.reference}</span><strong>{booking.customerName}</strong></div>
            <div><small>Updated</small><span>{formatAdminDateTime(booking.updatedAt)}</span></div>
            <div><small>Stripe</small><span>{booking.stripeReference ?? "—"}</span></div>
            <PaymentBadge status={booking.paymentStatus} />
            <AdminPaymentMoney
              paymentStatus={booking.paymentStatus}
              totalCents={booking.totalCents}
              depositCents={booking.depositCents}
              compact
            />
            <span aria-hidden="true">›</span>
          </Link>
        ))}
        {!bookings.length && <p className="admin-empty">No payments recorded yet.</p>}
      </section>
    </>
  );
}
