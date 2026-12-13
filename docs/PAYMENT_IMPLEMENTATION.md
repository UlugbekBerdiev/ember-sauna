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
5. Booking is created only after deposit succeeds (`/api/checkout/complete` or webhook). Status is **`CONFIRMED`** (auto-confirmed after successful deposit) with `paymentStatus=DEPOSIT_PAID` (or `FULLY_PAID` when deposit covers 100% / $0 promo).

## After delivery

- Admin delivery actions never mark a booking paid.
- Marking **delivered/setup** recalculates payment status (typically `BALANCE_DUE` when money remains).
- Collect remaining via:
  - **Record Cash** (partials allowed, receipt number, admin attribution, no duplicates via idempotency).
  - **Send Payment Link** (Stripe Checkout Session for remaining balance; Resend email + optional Twilio SMS to customer; admin can copy the URL; webhook completes ledger). Delivery mark is not required.
  - **Mark Fully Paid (Tap to Pay)** — out-of-band only; see below.

## Admin UI

Booking detail → Payments panel: totals, deposit, paid, remaining, status, Stripe refs, history, actions (Mark Fully Paid / Record Cash / Send Link / Issue Refund).

Delivery workflow labels (separate from payment): Booking Confirmed → Scheduled → Out for Delivery → Delivered/Setup → Rental Active / Completed.

## Stripe mode

| Setting | Source |
|---------|--------|
| Mode | `AppSetting.paymentMode` (admin Payments page) + env `PAYMENT_MODE` fallback |
| Session fallback KV | `"AppKv"` (not `AppSetting` — that name is payment settings only) |
| Test secrets | `STRIPE_SECRET_KEY_TEST`, `STRIPE_WEBHOOK_SECRET_TEST`, `STRIPE_PUBLISHABLE_KEY_TEST` (preferred) or `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_TEST` |
| Live secrets | `STRIPE_*_LIVE` / publishable live — **do not activate without approval** |

Checkout loads the publishable key from `/api/checkout/config` at runtime (not from a client-bundled NEXT_PUBLIC constant), so server-only `STRIPE_PUBLISHABLE_KEY_TEST` is enough for the Pay button.

Server refuses mismatched key prefixes (no live key while mode=test).

## Tap to Pay (iPhone) — v1 out-of-band

**Decision (Ulugbek):** do **not** build a native iOS Terminal app for v1.

Stripe Terminal Tap to Pay on iPhone needs a native iOS app, Apple entitlement, and on-device PI confirmation. This Next.js admin **cannot** collect Tap to Pay itself and must **never** fake Stripe success.

**v1 workflow**

1. Collect Tap to Pay (or other on-site card) outside the web app (Stripe app / phone reader / whatever Ulugbek already uses).
2. In admin → booking → Payments, click **Mark Fully Paid (Tap to Pay)**.
3. That writes a `TERMINAL` ledger row for the **remaining balance** and sets payment status to Fully Paid. No Stripe Terminal API call is made from the web app.

Automated remaining-balance paths remain **Record Cash** and **Send Link**.

## Security checklist

- [x] Amounts verified server-side against draft / remaining balance
- [x] Webhook signature verification
- [x] Idempotent deposit finalize + Stripe id uniqueness
- [x] No overpay on cash / link / out-of-band mark-paid apply
- [x] Admin auth on payment mutations
- [x] Additive migration via `ensureDatabase`
- [x] No PAN/CVC storage
- [ ] Live mode intentionally not activated

## Incomplete items

- Native iOS Tap to Pay app — deferred; manual Fully Paid is the v1 bridge.
- SMS body that includes the Checkout URL (owner SMS alert still fires; customer gets Resend email with the link when Resend is configured).
- Automatic Stripe refund webhook reconciliation (admin records refund after Stripe refund API call).
