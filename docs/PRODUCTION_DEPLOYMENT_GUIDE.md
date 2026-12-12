# Production Deployment Guide — Payments

This guide covers deploying the deposit payment system **without activating live charges** until Ulugbek approves.

## Before deploy

1. Confirm branch `feature/deposit-payment-system` tests pass (`npm test`, `npm run typecheck`, `npm run build`).
2. Review `docs/IMPLEMENTATION_AUDIT.md` and `docs/PAYMENT_IMPLEMENTATION.md`.
3. Keep `PAYMENT_MODE=test` in Production until cutover day.

## Vercel env (safe default = TEST)

| Variable | Required now | Notes |
|----------|--------------|-------|
| `DATABASE_URL` | yes | Existing |
| `SESSION_SECRET` / admin vars | yes | Existing |
| `PAYMENT_MODE` | yes | `test` |
| `STRIPE_SECRET_KEY_TEST` | yes for deposits | Server only |
| `STRIPE_WEBHOOK_SECRET_TEST` | yes for webhooks | Server only |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_TEST` | yes | Public |
| `RESEND_*` / Twilio | as today | Balance-link email + alerts |
| `STRIPE_*_LIVE` | **no** | Leave unset |

Migration `20261212180000_deposit_payment_system` applies through `ensureDatabase()` on first request (same pattern as prior SQL migrations). It is additive and backfills ledger rows for legacy `PAID` bookings.

## Stripe Dashboard (test)

1. Developers → Webhooks → endpoint `https://www.mobilesaunarent.com/api/stripe/webhook`
2. Events: `payment_intent.succeeded`, `checkout.session.completed`
3. Use the **test** signing secret in `STRIPE_WEBHOOK_SECRET_TEST`

## Cutover to live (future — requires explicit approval)

Only when Ulugbek approves:

1. Create live webhook endpoint + secrets.
2. Set `STRIPE_SECRET_KEY_LIVE`, `STRIPE_WEBHOOK_SECRET_LIVE`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_LIVE`.
3. Flip admin Payments mode to `live` (or `PAYMENT_MODE=live`) **after** keys are present.
4. Smoke-test one low-value booking, then deposit + balance link.
5. Do **not** leave test and live keys mixed on the same mode.

## Rollback notes

- Feature is additive; reverting code leaves new columns/tables in place (harmless).
- Do not drop `PaymentRecord` / enum values in production without a dedicated migration plan.
- Existing bookings remain readable; legacy `PAID` still means fully paid.

## Tap to Pay

v1: no native iOS app. Collect on-site card / Tap to Pay outside the web app, then use admin **Mark Fully Paid (Tap to Pay)**. See `docs/PAYMENT_IMPLEMENTATION.md`.
