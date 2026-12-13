# Implementation Audit — Deposit Payment System

**Date:** 2026-12-12  
**Branch:** `feature/deposit-payment-system`  
**Repo:** UlugbekBerdiev/ember-sauna  
**Constraint:** Protect existing calendar, pricing, check-in buffer, service area, promo, waiver, email/SMS, admin auth, cancellation, Stripe config, and mobile. No live payment activation.

---

## 1. Current architecture (as-is)

### Booking / checkout

| Area | Location | Behavior today |
|------|----------|----------------|
| Calendar + pricing | `src/components/booking-calendar.tsx`, `src/lib/pricing.ts`, `src/lib/booking-time.ts` | Multi-day pricing, buffers, closed days — must not change |
| Promo | `src/lib/promo.ts`, `src/lib/promo-code.ts` | Preview → PaymentIntent for **full** discounted total; `$0` free redeem confirms immediately |
| Waiver | `src/lib/customer-agreement.ts`, checkout UI | Required before card start; stamped into draft + booking |
| Card UI | `src/components/card-checkout.tsx` | Stripe Payment Element; button `Pay $X` for full amount |
| Create PI | `POST /api/checkout/payment-intent` | Amount = full `preview.amountDue` |
| Complete | `POST /api/checkout/complete` | Verifies succeeded PI amount vs draft; creates booking |
| Webhook | `POST /api/stripe/webhook` | `payment_intent.succeeded` → same finalize path |
| Draft storage | `CheckoutDraft` table (SQL-only, not Prisma model) | PI id → guest payload + amountCents |

### Booking persistence

- `Booking.totalCents` = amount charged (today = full rental after promo).
- `Booking.paymentStatus` enum: `PENDING | PAID | REFUNDED | FAILED`.
- Insert path hard-codes `paymentStatus = 'PAID'` and stores a single `stripeReference` (PaymentIntent id).
- No payment ledger, cash rows, refunds table, or balance fields.

### Ops / delivery

- `BookingStatus`: `PENDING_REVIEW → CONFIRMED / REJECTED`, then `AWAITING_DELIVERY` / `CONFIRMED → ACTIVE_ON_SITE → COMPLETED`, plus cancel.
- Admin detail (`src/app/admin/(protected)/bookings/[id]/page.tsx`): customer, delivery, schedule, agreement, status actions, audit log.
- Payment display: badge + optional Stripe PI id only. Admin Payments page lists `paymentStatus = PAID`.
- `MARK_DELIVERED` does **not** touch payment (good baseline for “delivery ≠ paid”).

### Stripe configuration

- Server: `STRIPE_SECRET_KEY` (`sk_` / `rk_` live or test) via `getStripe()`.
- Client: `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.
- Webhook: `STRIPE_WEBHOOK_SECRET`.
- No `PAYMENT_MODE`, no separate `*_TEST` / `*_LIVE` pairs, no admin mode badge.
- README still mentions incomplete Stripe in places; runtime already charges when env is set.

### Migrations

- Applied via `ensureDatabase()` (advisory lock + conditional SQL files), not only `prisma migrate deploy`.
- New payment schema **must** be added as a migration file **and** wired into `ensureDatabase()` the same way.

### Tests that must keep passing

Coverage already includes pricing, calendar blocks, booking time/buffer, promo, waiver UI, booking status, email helpers, card-checkout smoke, admin auth, service-area links, etc. Deposit work must not regress these.

---

## 2. Gaps vs requirements

| Requirement | Gap |
|-------------|-----|
| 30% deposit (admin-configurable) | Full charge only; no deposit % setting |
| Checkout copy / “PAY 30% DEPOSIT” | Full-pay button and summary |
| Remaining after delivery | No balance concept; delivery doesn’t surface amount due |
| Cash recording (partials, receipt, audit) | Missing |
| Stripe payment link / Checkout for balance + SMS/email | Missing |
| Webhooks: no overpay / duplicates for balance | Only deposit/full PI finalize; no balance session handling |
| Admin payment UI (totals, history, actions, statuses) | Minimal badge + PI |
| Payment statuses (Pending Deposit … Partially Refunded) | Four coarse statuses |
| Delivery workflow labels/statuses | Coarser path; no Out for Delivery / Scheduled |
| Stripe TEST MODE mandatory | Single key; can mix live/test if misconfigured |
| Payment ledger / idempotency keys | Draft + unique `stripeReference` only |
| Refunds action | None |
| Tap to Pay iPhone | None; needs native iOS — **cannot be completed in this web repo alone** |
| Docs | Missing payment / Stripe testing / deploy / Tap to Pay honesty |
| Automated deposit/balance/cash/link/refund scenarios | Missing |

---

## 3. Safe implementation strategy

### Principles

1. **Additive schema** — new enums, columns, and tables only; never drop booking/promo/agreement data.
2. **Keep existing `PAID` / `PENDING` / `REFUNDED` / `FAILED`** — map display labels; migrate semantics carefully for new rows.
3. **Ledger-first money** — every deposit, balance card, cash, link payment, and refund is a `PaymentRecord` with unique idempotency / Stripe ids.
4. **Compute remaining** from `totalCents − sum(successful credits) + refunds`; never trust the client for amounts.
5. **Delivery ≠ payment** — `MARK_DELIVERED` / new delivery transitions only change booking status and may flip payment to `BALANCE_DUE` when money remains; never auto-`PAID`.
6. **Stripe mode isolation** — resolve keys from `PAYMENT_MODE` + `STRIPE_*_TEST` / `STRIPE_*_LIVE`; reject mismatched key prefixes; badge in admin.
7. **Tap to Pay** — document native requirements; expose only a safe Terminal connection-token stub that errors clearly; **never** mark paid without Stripe confirmation.
8. **Stages** — schema → deposit checkout → ledger + status helpers → admin cash/link/refund → delivery labels → tests → docs; run `npm test` / typecheck after each major stage.

### Proposed data model (high level)

- `AppSetting` singleton: `depositPercent` (default 30), `paymentMode` (`test`|`live`). Do not reuse this name for KV/session storage (`AppKv`).
- `Booking`: `depositPercentSnapshot`, `depositCents`, keep `totalCents` as **final discounted rental total** (not merely amount charged today).
- `PaymentRecord`: bookingId, kind (`DEPOSIT`|`BALANCE`|`REFUND`), method (`CARD`|`CASH`|`PAYMENT_LINK`|`TERMINAL`), amountCents, status, stripe ids, cash receipt, adminUserId, paidAt, idempotencyKey.
- Expand `PaymentStatus` with deposit/balance/partial/refund variants.
- Expand `BookingStatus` with `SCHEDULED_FOR_DELIVERY`, `OUT_FOR_DELIVERY`, `DELIVERED_SETUP_COMPLETED` (map UI labels; keep legacy values working).

### Checkout behavior change

- PI amount = deposit cents from final discounted total (server-side).
- UI shows total, %, deposit due today, remaining after delivery; button **PAY N% DEPOSIT**.
- Booking created only after deposit PI succeeds (existing confirm-after-pay invariant).
- Free `$0` promo path unchanged → fully paid / confirmed.

### Incomplete / decision needed from Ulugbek

1. **Tap to Pay on iPhone** requires a native iOS app (or Stripe Terminal-capable app), Apple Tap to Pay entitlement, Stripe Terminal Location, and reader SDK — **out of scope for pure Next.js**. Backend can prepare connection tokens later; on-site collection in v1 = cash + payment link (+ optional future Terminal).
2. Whether post-deposit bookings should skip `PENDING_REVIEW` and land as `CONFIRMED` immediately (copy says “securing reservation”; today card bookings stay pending review until Approve).
3. Live key rollout / webhook endpoints for production — **do not activate** in this PR.

---

## 4. Regression risk map

| System | Risk if careless | Mitigation |
|--------|------------------|------------|
| Calendar / availability | Status enum churn frees/holds wrong days | Keep `CLOSED_BOOKING_STATUSES`; additive statuses hold availability like active rentals |
| Pricing / buffer / promo | Wrong deposit base | Deposit from server `preview` total only; reuse `applyPercentDiscount` |
| Waiver | Skipping acceptance | Keep agreement gate on PI create + finalize |
| Email / SMS | Broken create notifications | Keep post-commit notify; include deposit vs total in payload carefully |
| Admin auth | Open payment actions | All mutations via `requireAdmin()` server actions |
| Existing paid bookings | Look “unpaid” after enum change | Preserve `PAID`; treat as fully paid in helpers |
| Stripe env | Accidental live | Default mode `test`; refuse live without live keys; no secrets in client except publishable |

---

## 5. Stage checklist

- [x] Audit (this document)
- [x] Schema + `ensureDatabase` + payment helpers
- [x] Stripe mode resolver + TEST MODE badge
- [x] Deposit checkout (API + UI)
- [x] Finalize / webhook ledger for deposits
- [x] Delivery → Balance Due (no auto-paid)
- [x] Admin: Record Cash, Send Link, History, Refund
- [x] Payment link + webhook + overpay guards
- [x] Automated tests (multi-partial scenario + regressions)
- [x] Docs: `PAYMENT_IMPLEMENTATION.md`, `STRIPE_TESTING_GUIDE.md`, `PRODUCTION_DEPLOYMENT_GUIDE.md`, Tap to Pay section
- [ ] PR (no merge without approval; live payments off)

## 6. Decisions locked (Ulugbek) + remaining

1. **Post-deposit status:** auto-`CONFIRMED` after successful deposit (implemented).
2. **Tap to Pay:** no native iOS app in v1. Collect outside the web app, then admin **Mark Fully Paid (Tap to Pay)**. Cash + payment link remain the automated balance paths.
3. **Live Stripe** — intentionally not activated; leave mode=`test`.
4. Balance-link SMS body with Checkout URL still incomplete (email works when Resend is configured).
5. Do **not merge** without Ulugbek’s approval.

### Vercel / Production migrate note (2026-12-12)

1. First Preview migrate failed on untyped enum literals in the ledger backfill → fixed casts in `20261212193000_deposit_payment_system_v2`; `20261212180000` is a no-op supersession.
2. Preview and Production share Neon → a failed Preview migrate left **P3009** on Production for `20261212193000_deposit_payment_system_v2`.
3. `scripts/migrate.mjs` now inspects whether `PaymentRecord` / `depositCents` exist and runs `migrate resolve --applied` or `--rolled-back`, then retries deploy (never drops data). Backfill skips existing Stripe PI rows.
4. Manual steps for Ulugbek: `docs/PRODUCTION_DEPLOYMENT_GUIDE.md` → **Recover Prisma P3009**.
5. Runtime `ensureDatabase()` still applies v2 SQL if columns/tables are missing.
