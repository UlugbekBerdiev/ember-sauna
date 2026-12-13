# Production Deployment Guide — Payments

This guide covers deploying the deposit payment system **without activating live charges** until Ulugbek approves.

## Before deploy

1. Confirm branch `feature/deposit-payment-system` tests pass (`npm test`, `npm run typecheck`, `npm run build`).
2. Review `docs/IMPLEMENTATION_AUDIT.md` and `docs/PAYMENT_IMPLEMENTATION.md`.
3. Keep `PAYMENT_MODE=test` in Production until cutover day.

## Vercel env (safe default = TEST)

| Variable | Required now | Notes |
|----------|--------------|-------|
| `DATABASE_URL` | yes | Existing Neon (Preview and Production often share this) |
| `DATABASE_URL_UNPOOLED` | recommended | Same DB direct URL for migrations |
| `SESSION_SECRET` / admin vars | yes | Existing |
| `PAYMENT_MODE` | yes | `test` |
| `STRIPE_SECRET_KEY_TEST` | yes for deposits | Server only (`sk_test_…`) |
| `STRIPE_WEBHOOK_SECRET_TEST` | yes for webhooks | Server only |
| `STRIPE_PUBLISHABLE_KEY_TEST` | **preferred** for Pay button | Server-only `pk_test_…` (runtime; avoids empty NEXT_PUBLIC build inlining) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_TEST` | optional fallback | Also works if set for Production **and** included in a fresh build |
| `RESEND_*` / Twilio | as today | Balance-link email + alerts |
| `STRIPE_*_LIVE` | **no** | Leave unset |

After changing Stripe env vars: **Redeploy Production**. Then open `/api/checkout/config` — `publishableKey` must be a non-empty `pk_test_…` and `publishableKeyConfigured` true.

Schema is additive. Preferred migrations:

- `20261212180000_deposit_payment_system` — no-op supersession (older failed Preview attempt)
- `20261212193000_deposit_payment_system_v2` — real deposit/ledger SQL (idempotent)

Runtime `ensureDatabase()` also applies the v2 SQL on first request if columns/tables are missing.

### AppSetting name clash (Pay → “booking database is unavailable”)

`session-secret` used to create `"AppSetting"(key, value)`. Deposit payments need `"AppSetting"(id, depositPercent, paymentMode)`. On Production the KV table blocked `CREATE TABLE IF NOT EXISTS`, so Prisma settings upserts failed while `/api/checkout/config` still showed a fallback 30%.

Migration `20261213023000_fix_app_setting_kv_clash` (and the same SQL in `ensureDatabase`) renames the KV table to `"AppKv"` and creates the payment settings row. Renaming also renames the leftover `"AppSetting_pkey"` constraint on `"AppKv"` so recreating payment `"AppSetting"` does not collide. No data drop / no migrate reset. After deploy, Pay should start a test PaymentIntent instead of returning 503.

## Recover Prisma P3009 on Production (safe — no data drop)

Error shape:

```text
Error: P3009
migrate found failed migrations in the target database
The `20261212193000_deposit_payment_system_v2` migration ... failed
```

(or the older `20261212180000_deposit_payment_system` name)

**Do not** run `prisma migrate reset`, drop tables, or delete bookings/customers.

### Option A — Redeploy this branch (automated)

`scripts/migrate.mjs` inspects whether `"PaymentRecord"` / `Booking.depositCents` already exist:

- **Schema already present** → `prisma migrate resolve --applied <failed_name>`
- **Schema missing** → `prisma migrate resolve --rolled-back <failed_name>` then `prisma migrate deploy`

Redeploy Production from the fixed PR / commit. First HTTP request also runs `ensureDatabase()` as a backup.

### Option B — Manual resolve from Ulugbek’s machine (Neon Production URL)

Use the **Production** `DATABASE_URL` / `DATABASE_URL_UNPOOLED` (Vercel → Project → Settings → Environment Variables → Production). Never commit it.

```bash
cd /path/to/ember-sauna
git checkout feature/deposit-payment-system
git pull

export DATABASE_URL="postgresql://…neon.tech/…?sslmode=require"
# Prefer unpooled for migrate if you have it:
# export DATABASE_URL="$DATABASE_URL_UNPOOLED"
```

**1. See what failed**

```bash
npx prisma migrate status
```

**2. Check whether deposit schema is already on the DB** (psql, Neon SQL editor, or any Postgres client):

```sql
SELECT to_regclass('public."PaymentRecord"') AS payment_record;
SELECT 1
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'Booking'
  AND column_name = 'depositCents';
```

**3a. If BOTH exist (table + column) — mark failed migration(s) applied**

Schema was applied by a previous attempt or by `ensureDatabase`. Mark history complete without re-running SQL:

```bash
npx prisma migrate resolve --applied 20261212180000_deposit_payment_system
npx prisma migrate resolve --applied 20261212193000_deposit_payment_system_v2
npx prisma migrate deploy
npx prisma migrate status
```

**3b. If schema is missing — roll back the failed record, then deploy**

```bash
npx prisma migrate resolve --rolled-back 20261212180000_deposit_payment_system
npx prisma migrate resolve --rolled-back 20261212193000_deposit_payment_system_v2
npx prisma migrate deploy
npx prisma migrate status
```

The v2 SQL is idempotent (`IF NOT EXISTS`, safe backfill). It does **not** delete customer/booking rows.

**4. Redeploy on Vercel**

Trigger a Production redeploy so the build’s migrate step sees a clean history.

### Option C — Neon SQL only (last resort for history row)

Only if Prisma CLI cannot connect, and you have confirmed schema presence with the SELECTs above:

```sql
-- Inspect
SELECT migration_name, finished_at, rolled_back_at, logs
FROM "_prisma_migrations"
WHERE migration_name LIKE '%deposit_payment%'
ORDER BY started_at;

-- ONLY if PaymentRecord + depositCents already exist:
UPDATE "_prisma_migrations"
SET finished_at = NOW(),
    rolled_back_at = NULL,
    logs = NULL,
    applied_steps_count = 1
WHERE migration_name IN (
  '20261212180000_deposit_payment_system',
  '20261212193000_deposit_payment_system_v2'
)
AND finished_at IS NULL;
```

Prefer Option B (`migrate resolve`) over hand-editing `_prisma_migrations`.

## Stripe Dashboard (test)

1. Developers → Webhooks → endpoint `https://www.mobilesaunarent.com/api/stripe/webhook`
2. Events: `payment_intent.succeeded`, `checkout.session.completed`
3. Use the **test** signing secret in `STRIPE_WEBHOOK_SECRET_TEST`

## Cutover to live (requires explicit approval)

Exact env names the server reads (Vercel → Project → Settings → Environment Variables → **Production**):

| Purpose | Variable (exact) | Value must start with |
|---------|------------------|------------------------|
| Mode fallback | `PAYMENT_MODE` | `live` (admin Payments UI can also set DB mode) |
| Secret (required) | `STRIPE_SECRET_KEY_LIVE` | `sk_live_` or `rk_live_` |
| Publishable (preferred) | `STRIPE_PUBLISHABLE_KEY_LIVE` | `pk_live_` |
| Publishable (also ok) | `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_LIVE` | `pk_live_` |
| Webhook | `STRIPE_WEBHOOK_SECRET_LIVE` | `whsec_` |

**Do not** put the secret in a `NEXT_PUBLIC_*` name. Legacy `STRIPE_SECRET_KEY` is only used if it is already a live secret; a leftover `sk_test_` legacy key will not work in live mode.

### Vercel checklist before flipping live

1. Scope = **Production** (not Preview-only).
2. Names match the table exactly (including `_KEY_` and `_LIVE`).
3. `STRIPE_SECRET_KEY_LIVE` value is `sk_live_…` (or `rk_live_…`), not `pk_live_…`, not `sk_test_…`.
4. No wrapping quotes in the Vercel UI value field.
5. **Redeploy** Production after saving env vars (env changes do not apply to old deployments).
6. Create a **live** Stripe webhook → `https://www.mobilesaunarent.com/api/stripe/webhook` → put signing secret in `STRIPE_WEBHOOK_SECRET_LIVE`.
7. Flip admin **Payments** mode to `live` (and/or `PAYMENT_MODE=live`) only after the LIVE secret is set.
8. Confirm `GET /api/checkout/config` shows `paymentMode: "live"`, `publishableKey` starting with `pk_live_`, and `stripeSecrets.secretKeyLiveLooksLive: true`.

Steps:

1. Create live webhook endpoint + secrets.
2. Set `STRIPE_SECRET_KEY_LIVE`, `STRIPE_WEBHOOK_SECRET_LIVE`, `STRIPE_PUBLISHABLE_KEY_LIVE` (or `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_LIVE`).
3. Flip admin Payments mode to `live` (or `PAYMENT_MODE=live`) **after** keys are present.
4. Smoke-test one low-value booking, then deposit + balance link.
5. Do **not** leave test and live keys mixed on the same mode.

## Rollback notes

- Feature is additive; reverting code leaves new columns/tables in place (harmless).
- Do not drop `PaymentRecord` / enum values in production without a dedicated migration plan.
- Existing bookings remain readable; legacy `PAID` still means fully paid.

## Tap to Pay

v1: no native iOS app. Collect on-site card / Tap to Pay outside the web app, then use admin **Mark Fully Paid (Tap to Pay)**. See `docs/PAYMENT_IMPLEMENTATION.md`.
