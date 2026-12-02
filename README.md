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

Failed sends log a stable `reason` (`domain_not_verified`, `testing_recipient_only`, `invalid_api_key`, …) and return the same `reason` plus non-secret `fromDomain` in the Contact JSON body for operators inspecting Network/logs. User-facing copy stays generic.

If Resend shows `mobilesaunarent.com` as Verified but Contact still returns `domain_not_verified`, Production `RESEND_FROM_EMAIL` is almost certainly still on another domain (or the API key belongs to a different Resend team than the verified domain). Confirm `fromDomain` in the 502 JSON, then set:

```text
RESEND_FROM_EMAIL=Ember Sauna Co. <bookings@mobilesaunarent.com>
```

Use the same Resend account that owns the verified domain for `RESEND_API_KEY`. Paste without wrapping quotes. Redeploy Production after changing env.

## Stripe follow-up

Production payment support still requires Stripe account configuration, environment variables, a server-side PaymentIntent endpoint, idempotent booking/price snapshot creation, webhook signature verification, and Payment Element mounting. Live availability, delivery zones, taxes, deposits, legal agreements, and final policies also remain intentionally unimplemented until approved.
