# Payment Implementation

Deposit-first payments for Ember Sauna Co. bookings. Live charges stay disabled until explicitly approved.

## Money model

- **Rental total** (`Booking.totalCents`) = final discounted price (promo applied).
- **Deposit** = admin-configurable percent (default **30%**), computed server-side in cents from that total.
- **Remaining** = total − net succeeded ledger credits (deposits + balance − refunds).
- Every movement is a `PaymentRecord` (deposit / balance / refund) with an idempotency key and optional Stripe ids. Card PAN/CVC are never stored.

## Checkout (customer)

1. Customer accepts waiver + cancellation policy (existing agreement gate).
2. UI shows total, deposit %, deposit due today, remaining after delivery.
3. Button: **PAY N% DEPOSIT**.
4. `POST /api/checkout/payment-intent` creates a Stripe PaymentIntent for **deposit cents only** (TEST MODE keys when `PAYMENT_MODE=test`).
5. Booking is created only after deposit succeeds (`/api/checkout/complete` or webhook). Status starts `PENDING_REVIEW` with `paymentStatus=DEPOSIT_PAID` (or `FULLY_PAID` when deposit covers 100% / $0 promo).

## After delivery

- Admin delivery actions never mark a booking paid.
- Marking **delivered/setup** recalculates payment status (typically `BALANCE_DUE` when money remains).
- Collect remaining via:
  - **Record Cash** (partials allowed, receipt number, admin attribution, no duplicates via idempotency).
  - **Send Link** (Stripe Checkout Session for remaining balance; email to customer; webhook completes ledger).
  - **Collect Card / Tap to Pay** — web admin refuses honestly; see Tap to Pay section.

## Admin UI

Booking detail → Payments panel: totals, deposit, paid, remaining, status, Stripe refs, history, actions (Collect Card, Record Cash, Send Link, Issue Refund).

Delivery workflow labels (separate from payment): Booking Confirmed → Scheduled → Out for Delivery → Delivered/Setup → Rental Active / Completed.

## Stripe mode

| Setting | Source |
|---------|--------|
| Mode | `AppSetting.paymentMode` (admin Payments page) + env `PAYMENT_MODE` fallback |
| Test secrets | `STRIPE_SECRET_KEY_TEST`, `STRIPE_WEBHOOK_SECRET_TEST`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_TEST` |
| Live secrets | `STRIPE_*_LIVE` / publishable live — **do not activate without approval** |

Server refuses mismatched key prefixes (no live key while mode=test).

## Tap to Pay (iPhone) — honest limitations

Stripe Terminal **Tap to Pay on iPhone** is **not** something this Next.js site can finish alone:

- Requires a **native iOS app** embedding the Stripe Terminal SDK.
- Requires Apple **Tap to Pay entitlement** and a Stripe Terminal Location / connection token flow.
- Reader discovery, payment collection, and PI confirmation happen on-device.

**What this repo does**

- Documents the gap.
- Admin **Collect Card** returns a clear error instead of faking success.
- Backend can later add a signed connection-token endpoint for a real iOS app; until then use **cash** or **payment link**.

## Security checklist

- [x] Amounts verified server-side against draft / remaining balance
- [x] Webhook signature verification
- [x] Idempotent deposit finalize + Stripe id uniqueness
- [x] No overpay on cash / link apply
- [x] Admin auth on payment mutations
- [x] Additive migration via `ensureDatabase`
- [x] No PAN/CVC storage
- [ ] Live mode intentionally not activated

## Incomplete items

- Native iOS Tap to Pay app (external).
- SMS body that includes the Checkout URL (owner SMS alert still fires; customer gets Resend email with the link when Resend is configured).
- Automatic Stripe refund webhook reconciliation (admin records refund after Stripe refund API call).
