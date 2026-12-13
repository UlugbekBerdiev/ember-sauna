import { formatCurrency } from "@/lib/pricing";
import { paymentStatusLabel } from "@/lib/payment-math";
import { formatAdminDateTime, PaymentBadge } from "@/components/admin/admin-ui";
import { SendPaymentLinkButton } from "@/components/admin/send-payment-link-button";
import { StatusActionForm } from "@/components/admin/status-action-form";
import type { PaymentStatus } from "@/generated/prisma/enums";
import {
  issueRefundAction,
  markFullyPaidOutOfBandAction,
  recordCashAction,
  sendBalancePaymentLinkAction,
} from "@/app/admin/(protected)/bookings/payment-actions";

type PaymentRow = {
  id: string;
  kind: string;
  method: string;
  status: string;
  amountCents: number;
  cashReceiptNumber: string | null;
  stripePaymentIntentId: string | null;
  stripeCheckoutSessionId: string | null;
  note: string | null;
  paidAt: Date | null;
  createdAt: Date;
  recordedByAdmin: { username: string } | null;
};

export function BookingPaymentPanel({
  bookingId,
  paymentStatus,
  totalCents,
  depositCents,
  depositPercent,
  paidCents,
  remainingCents,
  payments,
  stripeReference,
}: {
  bookingId: string;
  paymentStatus: PaymentStatus;
  totalCents: number;
  depositCents: number;
  depositPercent: number;
  paidCents: number;
  remainingCents: number;
  payments: PaymentRow[];
  stripeReference: string | null;
}) {
  // Always .bind() imported Server Actions — never pass an inline async closure
  // into a Client Component (StatusActionForm / SendPaymentLinkButton). That
  // throws during RSC serialization: "Functions cannot be passed directly to
  // Client Components unless you explicitly expose it by marking it with use server"
  // and blanks the whole booking detail page (Admin page unavailable).
  const recordCash = recordCashAction.bind(null, bookingId);
  const refund = issueRefundAction.bind(null, bookingId);
  const sendBalanceLink = sendBalancePaymentLinkAction.bind(null, bookingId);
  const markFullyPaid = markFullyPaidOutOfBandAction.bind(null, bookingId);
  // Same visibility rule as Mark Fully Paid / cash: any positive remaining balance.
  // Stripe's $0.50 floor is enforced when creating the Checkout session, not by hiding the UI.
  const hasRemainingBalance = remainingCents > 0;
  const meetsCardMinimum = remainingCents >= 50;

  return (
    <section className="admin-panel" data-testid="admin-booking-payments">
      <h2>Payments</h2>
      <p>
        <PaymentBadge status={paymentStatus} /> · status is independent of delivery
      </p>
      <div className="admin-time-grid">
        <div><span>Rental total</span><strong>{formatCurrency(totalCents)}</strong></div>
        <div><span>Deposit ({depositPercent}%)</span><strong>{formatCurrency(depositCents)}</strong></div>
        <div><span>Received</span><strong>{formatCurrency(paidCents)}</strong></div>
        <div><span>Balance remaining</span><strong>{formatCurrency(remainingCents)}</strong></div>
      </div>
      {remainingCents > 0 && paidCents > 0 && (
        <p className="placeholder-note">
          Deposit/partial collected: {formatCurrency(paidCents)}. Customer still owes{" "}
          {formatCurrency(remainingCents)} of {formatCurrency(totalCents)} total — do not treat the
          rental total as already paid.
        </p>
      )}
      {stripeReference && (
        <p><span className="admin-label">Primary Stripe ref</span> <code>{stripeReference}</code></p>
      )}

      <h3>Actions</h3>
      <div className="admin-action-row">
        {hasRemainingBalance && (
          <StatusActionForm
            action={markFullyPaid}
            label="Mark Fully Paid (Tap to Pay)"
            requireConfirm
            confirmMessage="Confirm you already collected the remaining balance outside this app (Tap to Pay / on-site card), then mark Fully Paid?"
          />
        )}
      </div>

      {/* Dedicated block (same pattern as Record Cash) so the control is not easy to miss in the action row. */}
      {hasRemainingBalance && (
        <div
          className="admin-inline-form"
          style={{ marginTop: "1rem" }}
          data-testid="admin-send-payment-link"
        >
          <h3>Send Payment Link</h3>
          <p className="placeholder-note">
            Creates a Stripe Checkout link for the <strong>balance remaining</strong>{" "}
            ({formatCurrency(remainingCents)}). Delivery does <em>not</em> have to be marked first.
            Works while status is Deposit Paid. Customer email uses Resend; SMS uses Twilio when
            configured. After you click, a copyable Checkout URL appears below the button.
          </p>
          {meetsCardMinimum ? (
            <SendPaymentLinkButton sendAction={sendBalanceLink} />
          ) : (
            <p className="placeholder-note">
              Remaining balance is below Stripe’s card minimum ($0.50). Use Record Cash instead.
            </p>
          )}
        </div>
      )}

      <form action={recordCash} className="admin-inline-form" style={{ marginTop: "1rem" }}>
        <h3>Record Cash</h3>
        <label>
          Amount (USD)
          <input name="amount" type="number" min="0.01" step="0.01" required />
        </label>
        <label>
          Date
          <input name="paidAt" type="datetime-local" />
        </label>
        <label>
          Note
          <input name="note" type="text" maxLength={500} placeholder="Optional" />
        </label>
        <button className="button" type="submit">Save cash payment</button>
      </form>
      <form action={refund} className="admin-inline-form" style={{ marginTop: "1rem" }}>
        <h3>Issue Refund</h3>
        <label>
          Amount (USD)
          <input name="amount" type="number" min="0.01" step="0.01" required />
        </label>
        <label>
          Note
          <input name="note" type="text" maxLength={500} placeholder="Reason" />
        </label>
        <button className="button" type="submit">Issue refund</button>
      </form>

      <h3>History</h3>
      {payments.length ? (
        payments.map((row) => (
          <p key={row.id}>
            {formatAdminDateTime(row.paidAt ?? row.createdAt)} · {row.kind} · {row.method} ·{" "}
            {row.status} · {formatCurrency(row.amountCents)}
            {row.cashReceiptNumber ? ` · receipt ${row.cashReceiptNumber}` : ""}
            {row.stripePaymentIntentId ? ` · ${row.stripePaymentIntentId}` : ""}
            {row.stripeCheckoutSessionId ? ` · ${row.stripeCheckoutSessionId}` : ""}
            {row.recordedByAdmin ? ` · ${row.recordedByAdmin.username}` : ""}
            {row.note ? ` · ${row.note}` : ""}
          </p>
        ))
      ) : (
        <p className="admin-empty">No payment history yet.</p>
      )}
      <p className="placeholder-note">
        Display status: {paymentStatusLabel(paymentStatus)}. Tap to Pay is out-of-band in v1: collect
        on the phone outside this app, then use <strong>Mark Fully Paid (Tap to Pay)</strong>. Automated
        remaining-balance paths are <strong>Record Cash</strong> and <strong>Send Payment Link</strong>.
      </p>
    </section>
  );
}
