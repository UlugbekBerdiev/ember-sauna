# Ember Sauna Co.

Phase-one responsive public site and booking-flow foundation built with Next.js, TypeScript, and Tailwind CSS.

## Local development

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

## Admin development

The admin area uses PostgreSQL and Prisma. Copy `.env.example` to `.env` and provide:

- `DATABASE_URL` for the local PostgreSQL database
- `SESSION_SECRET`, a unique random value of at least 32 characters
- `ADMIN_SETUP_CODE`, a private setup code; 32 or more characters is recommended
- optionally `ADMIN_USERNAME` and `ADMIN_PASSWORD` for seed-time admin creation
- optionally `ADMIN_EMAIL`

Never commit `.env` or share its values. For local-only development, choose your own throwaway password of at least 12 characters. No default password is included in this repository.

Prepare the database and fake sample bookings:

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

When `ADMIN_USERNAME` and `ADMIN_PASSWORD` are omitted, visit `http://localhost:3000/admin/setup` once and enter `ADMIN_SETUP_CODE` to choose the owner credentials. The setup route redirects to login after an admin exists. Sign in at `/admin/login` with the configured username and password.

### Site-wide promo code (EMBER20)

Production creates reusable code **`EMBER20`** (20% off, unlimited uses until expiry) when migration `20261203010000_promo_reusable_ember20` runs. On this app that happens automatically via `ensureDatabase()` on the next request after deploy (same path as other schema migrations). Expiry is set to **activation time + 1 calendar month**.

If the code is missing after deploy:

1. Confirm the migration applied (PromoCode columns `reusable` / `expiresAt` exist), or hit any booking/admin page so `ensureDatabase()` can apply pending SQL.
2. Or create it from a one-off script / Node REPL against production with `createPromoCode({ code: "EMBER20", percentOff: 20, reusable: true, expiresAt: promoExpiresInOneMonth() })` from `@/lib/promo`.
3. Or insert SQL:

```sql
INSERT INTO "PromoCode" (id, code, "percentOff", "createdAt", reusable, "expiresAt")
VALUES (gen_random_uuid()::text, 'EMBER20', 20, CURRENT_TIMESTAMP, true, CURRENT_TIMESTAMP + INTERVAL '1 month')
ON CONFLICT ("code") DO NOTHING;
```

Retire it anytime from **Admin → Promo codes**. Local `npm run db:seed` also creates EMBER20 when absent (does not reset an existing row).

## Quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Current scope

- Public Home, Sauna, Pricing, FAQ, and Contact pages
- Responsive booking calendar with per-day prices and multi-day discounts
- Session-persisted date, customer, and delivery details
- Branded checkout shell with an explicit Stripe Payment Element mount point
- Protected admin dashboard, booking operations, status audit trail, and first-run owner setup

Rates and photography are clearly labeled local placeholders. The checkout does not create a PaymentIntent, accept cards, or simulate payment success.

## Resend email (bookings + Contact)

Contact (`POST /api/contact`) and booking lifecycle emails both use Resend.

Set these on **Vercel → Project → Settings → Environment Variables → Production** (Preview too if you test there):

| Variable | Required | Notes |
|---|---|---|
| `RESEND_API_KEY` | yes | From [Resend API keys](https://resend.com/api-keys) |
| `RESEND_FROM_EMAIL` | yes | Must use a **verified** domain, e.g. `Ember Sauna Co. <bookings@mobilesaunarent.com>` |
| `BOOKING_NOTIFY_EMAIL` | yes (or `ADMIN_EMAIL`) | Owner inbox for booking notices and Contact form **To**. Contact sets **Reply-To** to the customer. |

### Domain requirements

1. In [Resend Domains](https://resend.com/domains), add `mobilesaunarent.com` (or your sending domain).
2. Publish the SPF/DKIM DNS records Resend shows; wait until status is **Verified**.
3. Set `RESEND_FROM_EMAIL` to an address on that verified domain (the mailbox does not need to exist elsewhere).
4. Redeploy or restart so Vercel picks up env changes.

`onboarding@resend.dev` is test-only and can only send to the Resend account owner's email. Using it (or an unverified `from` domain) makes Contact return HTTP **502** with `error: "send"`. Missing env vars return **503** `error: "unavailable"`.

Failed sends log a stable `reason` (`domain_not_verified`, `testing_recipient_only`, `invalid_api_key`, …) and return the same `reason` in the JSON body for operators inspecting Network/logs. User-facing copy stays generic.

## Meta Pixel

Site-wide Meta Pixel loads only when `NEXT_PUBLIC_META_PIXEL_ID` is set. Leave it unset for local/preview without ads tracking.

Set on **Vercel → Project → Settings → Environment Variables → Production** (Preview too if you test ads there):

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_META_PIXEL_ID` | for ads | Numeric Pixel ID from Meta Events Manager. Redeploy after adding. |

When configured, the root layout injects the Pixel (`PageView` on load; Meta history listener covers App Router navigations). Booking funnel also fires `Lead` (details → payment), `InitiateCheckout` (payment step), and `Purchase` / `Schedule` on successful confirmation.

## Stripe follow-up

Production payment support still requires Stripe account configuration, environment variables, a server-side PaymentIntent endpoint, idempotent booking/price snapshot creation, webhook signature verification, and Payment Element mounting. Live availability, delivery zones, taxes, deposits, legal agreements, and final policies also remain intentionally unimplemented until approved.
