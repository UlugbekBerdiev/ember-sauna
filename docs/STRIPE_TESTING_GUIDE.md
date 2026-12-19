# Stripe Testing Guide

## Prerequisites

1. Stripe account in **Test mode**.
2. Env vars (local `.env` or Vercel Preview):

```bash
PAYMENT_MODE=test
STRIPE_SECRET_KEY_TEST=sk_test_...
STRIPE_WEBHOOK_SECRET_TEST=whsec_...
STRIPE_PUBLISHABLE_KEY_TEST=pk_test_...
# optional fallback (can be build-inlined by Next):
# NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_TEST=pk_test_...
```

Prefer server-only `STRIPE_PUBLISHABLE_KEY_TEST`. Legacy/`NEXT_PUBLIC_*` vars still work if they are test-prefixed and mode is `test`.

3. Admin → Payments shows **TEST MODE**. Deposit percent defaults to 30.

## Local webhook forwarding

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copy the webhook signing secret into `STRIPE_WEBHOOK_SECRET_TEST`.

## Deposit checkout

1. Book a stay through `/book` → details → payment.
2. Confirm summary shows total, 30% deposit, remaining.
3. Accept agreement → **PAY 30% DEPOSIT**.
4. Use test card `4242 4242 4242 4242`, any future expiry, any CVC.
5. Expect confirmation page + admin booking **Confirmed** with payment `Deposit Paid` and a deposit `PaymentRecord` (no pending-review step after deposit).

### Failure cases

- Decline: `4000 0000 0000 0002` — booking must **not** be created.
- Skip agreement — pay button stays disabled / blocked.

## Balance / payment link

Marking delivered is **optional** for collecting the remainder (it only flips the label toward Balance Due). You can send the balance link while status is still Deposit Paid.

1. Admin → **Bookings** → click the booking row (not the Payments list page).
2. On the booking detail page, scroll to the **Payments** panel (`data-testid="admin-booking-payments"`).
3. Confirm **Balance remaining** is greater than $0 (Deposit Paid is fine; delivery not required).
4. Find the **Send Payment Link** heading (same style block as Record Cash) and click the **Send Payment Link** button (`data-testid="admin-send-payment-link-button"`).
5. Customer gets Resend email (and Twilio SMS when configured). Admin also sees a copyable Checkout URL + **Copy link**.
6. Customer pays with test card → lands on `/book/confirmation?reference=…&balance=1` with **Balance paid / Fully Paid** copy (not “pending Ember review”) → webhook → Fully Paid in admin.
7. Alternatives: **Record Cash**, or **Mark Fully Paid (Tap to Pay)** after collecting outside the app.
8. Replaying the same webhook must not double-credit (idempotent).

Not on `/admin/payments` (settings + booking list only) — only on `/admin/bookings/[id]`.

## Multi-partial scenario ($400)

| Step | Amount | Expected status |
|------|--------|-----------------|
| Deposit 30% | $120 | Deposit Paid |
| Deliver | — | Balance Due |
| Cash | $100 | Partially Paid |
| Card/link | $180 | Fully Paid |

## Refunds

Admin **Issue Refund** calls Stripe Refunds API when a PaymentIntent exists, then writes a `REFUND` ledger row. Remaining / status become Partially Refunded or Refunded.

## Do not

- Point test webhooks at live keys (or the reverse).
- Commit secrets.
- Switch admin mode to `live` without Ulugbek’s approval and live webhook endpoints.
