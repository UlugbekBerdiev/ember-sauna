import "server-only";

import { randomBytes, randomUUID } from "node:crypto";
import pg from "pg";
import { ensureDatabase } from "@/lib/ensure-database";
import { sendBookingAlert } from "@/lib/booking-alert";
import {
  notifyBookingCreated,
  toBookingEmailPayload,
} from "@/lib/booking-email";
import { firstDetailError } from "@/lib/booking-details";
import { calculateBookingSchedule, wallInstant } from "@/lib/booking-time";
import { getAdminStatusLabel } from "@/lib/booking-status";
import type { BookingStatus } from "@/generated/prisma/enums";
import { listOpenStays, lockOpenStays } from "@/lib/open-stays";
import type { AgreementAcceptanceRecord } from "@/lib/customer-agreement";
import { billableDateKeys, calculateRentalPrice, fromDateKey, toDateKey } from "@/lib/pricing";
import {
  applyPercentDiscount,
  checkPromoAvailability,
  generatePromoCode,
  normalizePromoCode,
  promoExpiresInOneMonth,
} from "@/lib/promo-code";
import { finalizeCheckoutMoney, resolveDraftPromoCode } from "@/lib/checkout-money";
import { DEFAULT_DEPOSIT_PERCENT } from "@/lib/payment-math";

export {
  applyPercentDiscount,
  checkPromoAvailability,
  generatePromoCode,
  normalizePromoCode,
  promoExpiresInOneMonth,
};
export { finalizeCheckoutMoney, resolveDraftPromoCode } from "@/lib/checkout-money";

export type PromoQuote = {
  code: string;
  percentOff: number;
  discountCents: number;
  totalCents: number;
  reusable: boolean;
  expiresAt: string | null;
};

export type PromoRecord = {
  id: string;
  code: string;
  percentOff: number;
  createdAt: Date;
  redeemedAt: Date | null;
  bookingReference: string | null;
  reusable: boolean;
  expiresAt: Date | null;
};

export async function createPromoCode(input: {
  code?: string;
  percentOff: number;
  reusable?: boolean;
  expiresAt?: Date | null;
}) {
  const percentOff = Number(input.percentOff);
  if (!Number.isInteger(percentOff) || percentOff < 1 || percentOff > 100) {
    throw new PromoError("percent", "Choose a discount from 1 to 100 percent.");
  }
  const code = input.code?.trim() ? normalizePromoCode(input.code) : generatePromoCode();
  if (!code) throw new PromoError("code", "Use 4 to 24 letters or numbers.");
  const reusable = Boolean(input.reusable);
  const expiresAt = input.expiresAt ?? null;
  if (expiresAt && Number.isNaN(expiresAt.getTime())) {
    throw new PromoError("expired", "Choose a valid expiration date.");
  }

  return withClient(async (client) => {
    try {
      const result = await client.query<{ code: string }>(
        `insert into "PromoCode" (id, code, "percentOff", reusable, "expiresAt")
         values ($1, $2, $3, $4, $5)
         returning code`,
        [randomUUID(), code, percentOff, reusable, expiresAt],
      );
      return result.rows[0].code;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new PromoError("code", "That code already exists.");
      }
      throw error;
    }
  });
}

export async function listPromoCodes() {
  return withClient(async (client) => {
    const result = await client.query<PromoRecord>(
      `select promo.id, promo.code, promo."percentOff", promo."createdAt", promo."redeemedAt",
              promo.reusable, promo."expiresAt",
              booking.reference as "bookingReference"
       from "PromoCode" promo
       left join "Booking" booking on booking.id = promo."bookingId"
       order by promo."createdAt" desc
       limit 100`,
    );
    return result.rows;
  });
}

export async function retirePromoCode(id: string) {
  return withClient(async (client) => {
    const result = await client.query(
      `update "PromoCode"
       set "redeemedAt" = now()
       where id = $1 and "redeemedAt" is null and "bookingId" is null`,
      [id],
    );
    return (result.rowCount ?? 0) > 0;
  });
}

export async function quotePromoCode(
  codeInput: string,
  dateKeys: string[],
  checkInTime: string,
  checkOutTime: string,
) {
  const code = normalizePromoCode(codeInput);
  if (!code) throw new PromoError("invalid", "That code is not valid.");
  const stays = await listOpenStays();
  const schedule = calculateBookingSchedule(dateKeys, checkInTime, checkOutTime, new Date(), stays);
  if (!schedule) throw new PromoError("dates", scheduleError({ checkInTime }));
  const pricing = priceSchedule(dateKeys, schedule);

  return withClient(async (client) => {
    const promo = await findAvailableCode(client, code);
    const discount = applyPercentDiscount(pricing.total, promo.percentOff);
    return {
      code: promo.code,
      percentOff: promo.percentOff,
      discountCents: discount.discountCents,
      totalCents: discount.totalCents,
      reusable: promo.reusable,
      expiresAt: promo.expiresAt ? promo.expiresAt.toISOString() : null,
    } satisfies PromoQuote;
  });
}

export type RedeemInput = {
  code: string;
  dates: string[];
  checkInTime: string;
  checkOutTime: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  notes: string;
  agreement?: AgreementAcceptanceRecord;
};

export async function redeemFreePromo(input: RedeemInput) {
  const code = normalizePromoCode(input.code);
  if (!code) throw new PromoError("invalid", "That code is not valid.");
  assertDetails(input);
  const guest = readGuest(input);

  const created = await withClient(async (client) => {
    await client.query("begin");
    try {
      const stays = await lockOpenStays(client);
      const schedule = calculateBookingSchedule(guest.dates, guest.checkInTime, guest.checkOutTime, new Date(), stays);
      if (!schedule) throw new PromoError("dates", scheduleError(guest));
      const pricing = priceSchedule(guest.dates, schedule);
      const promo = await client.query<PromoRow>(
        `select id, code, "percentOff", "redeemedAt", reusable, "expiresAt"
         from "PromoCode"
         where code = $1
         for update`,
        [code],
      );
      const row = promo.rows[0];
      if (!row) throw new PromoError("invalid", "That code is not valid.");
      assertPromoAvailable(row);
      const discount = applyPercentDiscount(pricing.total, row.percentOff);
      if (discount.totalCents !== 0) {
        throw new PromoError(
          "balance",
          row.reusable
            ? "This code does not cover the full total. Pay the remaining balance by card."
            : "This code does not cover the full total. Pay the remaining balance by card. The code stays unused until that payment succeeds.",
        );
      }

      if (!input.agreement?.agreementAccepted) {
        throw new PromoError("agreement", "Please review and accept the Customer Agreement before continuing to payment.");
      }

      const bookingId = randomUUID();
      // Fully discounted bookings skip Stripe and are confirmed immediately (UI says confirmed).
      const reference = await insertBooking(client, {
        id: bookingId,
        guest,
        schedule,
        pricing,
        totalCents: 0,
        depositCents: 0,
        depositPercent: 100,
        paymentStatus: "FULLY_PAID",
        stripeReference: null,
        promoCode: row.code,
        promoDiscountCents: discount.discountCents,
        status: "CONFIRMED",
        agreement: input.agreement,
      });
      if (!row.reusable) {
        const redeemed = await client.query(
          `update "PromoCode"
           set "redeemedAt" = now(), "bookingId" = $2
           where id = $1 and "redeemedAt" is null`,
          [row.id, bookingId],
        );
        if ((redeemed.rowCount ?? 0) !== 1) {
          throw new PromoError("used", "That code has already been used.");
        }
      }
      await client.query("commit");
      return { reference, code: row.code, schedule };
    } catch (error) {
      await client.query("rollback").catch(() => undefined);
      throw error;
    }
  });

  // Email after commit so Resend failures never roll back a saved $0 booking.
  await notifyBookingCreatedEmails(created.reference, guest, created.schedule, 0, "CONFIRMED", "FULLY_PAID");
  return { reference: created.reference, code: created.code };
}

const PAID_START_GRACE_MS = 2 * 60 * 60 * 1000;

export class PromoError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

function priceSchedule(dateKeys: string[], schedule: { checkInAt: string; checkOutAt: string }) {
  return priceDates(billableDateKeys(dateKeys, schedule.checkInAt, schedule.checkOutAt));
}

function priceDates(dateKeys: string[]) {
  if (!Array.isArray(dateKeys) || dateKeys.length < 1 || dateKeys.length > 14) {
    throw new PromoError("dates", "Choose dates that are still available.");
  }
  const dates = dateKeys.map((key) => {
    if (typeof key !== "string" || toDateKey(fromDateKey(key)) !== key) {
      throw new PromoError("dates", "Choose dates that are still available.");
    }
    return fromDateKey(key);
  });
  const pricing = calculateRentalPrice(dates);
  if (!pricing.lineItems.length || pricing.total < 1) {
    throw new PromoError("dates", "Choose dates that are still available.");
  }
  return pricing;
}

/**
 * Strict checks for new checkouts only. finalizePaidCheckout keeps the looser
 * readGuest so a card that is already charged still gets its booking.
 */
function assertDetails(input: RedeemInput) {
  const message = firstDetailError(input);
  if (message) throw new PromoError("details", message);
}

function readGuest(input: RedeemInput) {
  const text = (value: string, max: number) => value.trim().slice(0, max);
  const firstName = text(input.firstName ?? "", 40);
  const lastName = text(input.lastName ?? "", 40);
  const email = text(input.email ?? "", 120).toLowerCase();
  const phone = text(input.phone ?? "", 20);
  const address = text(input.address ?? "", 120);
  const city = text(input.city ?? "", 60);
  const state = text(input.state ?? "", 2).toUpperCase();
  const zip = text(String(input.zip ?? ""), 10);
  const notes = text(input.notes ?? "", 500);
  const checkInTime = text(input.checkInTime ?? "", 5);
  const checkOutTime = text(input.checkOutTime ?? "", 5);
  if (
    firstName.length < 1
    || lastName.length < 1
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || phone.length < 7
    || address.length < 4
    || city.length < 2
    || !/^[A-Z]{2}$/.test(state)
    || zip.length < 3
  ) {
    throw new PromoError("details", "Check the contact and delivery details, then try the code again.");
  }
  return {
    dates: input.dates,
    checkInTime,
    checkOutTime,
    firstName,
    lastName,
    email,
    phone,
    address,
    city,
    state,
    zip,
    notes,
  };
}

export async function previewCheckout(input: RedeemInput) {
  const code = input.code?.trim() ? normalizePromoCode(input.code) : "";
  if (input.code?.trim() && !code) throw new PromoError("invalid", "That code is not valid.");
  assertDetails(input);
  const guest = readGuest({ ...input, code });
  const stays = await listOpenStays();
  const schedule = calculateBookingSchedule(guest.dates, guest.checkInTime, guest.checkOutTime, new Date(), stays);
  if (!schedule) throw new PromoError("dates", scheduleError(guest));
  const pricing = priceSchedule(guest.dates, schedule);
  if (!code) {
    return {
      pricing,
      promo: null as PromoQuote | null,
      amountDue: pricing.total,
      promoDiscountCents: 0,
    };
  }
  const promo = await quotePromoCode(code, guest.dates, guest.checkInTime, guest.checkOutTime);
  return {
    pricing,
    promo,
    amountDue: promo.totalCents,
    promoDiscountCents: promo.discountCents,
  };
}

export async function rememberCheckout(
  paymentIntentId: string,
  input: RedeemInput,
  amounts: {
    depositCents: number;
    totalCents: number;
    depositPercent: number;
    promoCode: string | null;
  },
) {
  return withClient(async (client) => {
    await client.query(
      `insert into "CheckoutDraft" ("paymentIntentId", payload, "amountCents", "promoCode", "totalCents", "depositPercent")
       values ($1, $2::jsonb, $3, $4, $5, $6)
       on conflict ("paymentIntentId") do update
       set payload = excluded.payload,
           "amountCents" = excluded."amountCents",
           "promoCode" = excluded."promoCode",
           "totalCents" = excluded."totalCents",
           "depositPercent" = excluded."depositPercent"`,
      [
        paymentIntentId,
        JSON.stringify(input),
        amounts.depositCents,
        amounts.promoCode,
        amounts.totalCents,
        amounts.depositPercent,
      ],
    );
  });
}

/** The saved checkout for a card payment, or null when this payment has none. */
export async function readCheckoutDraft(paymentIntentId: string) {
  return withClient(async (client) => {
    const result = await client.query<{ payload: RedeemInput; amountCents: number }>(
      `select payload, "amountCents" from "CheckoutDraft" where "paymentIntentId" = $1`,
      [paymentIntentId],
    );
    return result.rows[0] ?? null;
  });
}

export async function finalizePaidCheckout(paymentIntentId: string, chargedCents: number) {
  if (!/^pi_[A-Za-z0-9_]+$/.test(paymentIntentId)) {
    throw new PromoError("invalid", "This payment could not be confirmed.");
  }
  if (!Number.isInteger(chargedCents) || chargedCents < 50) {
    throw new PromoError("balance", "The amount charged does not match this booking.");
  }

  const created = await withClient(async (client) => {
    await client.query("begin");
    try {
      const existingPayment = await client.query<{ bookingId: string; reference: string }>(
        `select p."bookingId", b.reference
         from "PaymentRecord" p
         join "Booking" b on b.id = p."bookingId"
         where p."stripePaymentIntentId" = $1
         limit 1`,
        [paymentIntentId],
      );
      if (existingPayment.rows[0]) {
        await client.query("commit");
        return { kind: "existing" as const, reference: existingPayment.rows[0].reference };
      }

      const existing = await client.query<{ reference: string }>(
        `select reference from "Booking" where "stripeReference" = $1`,
        [paymentIntentId],
      );
      if (existing.rows[0]) {
        await client.query("commit");
        return { kind: "existing" as const, reference: existing.rows[0].reference };
      }

      const draft = await client.query<{
        payload: RedeemInput;
        amountCents: number;
        promoCode: string | null;
        totalCents: number | null;
        depositPercent: number | null;
      }>(
        `select payload, "amountCents", "promoCode", "totalCents", "depositPercent"
         from "CheckoutDraft"
         where "paymentIntentId" = $1
         for update`,
        [paymentIntentId],
      );
      const saved = draft.rows[0];
      if (!saved) throw new PromoError("missing", "This payment has no booking to confirm.");
      if (saved.amountCents !== chargedCents) {
        throw new PromoError("balance", "The amount charged does not match this booking.");
      }

      const guest = readGuest(saved.payload);
      const agreement = saved.payload.agreement;
      if (!agreement?.agreementAccepted) {
        throw new PromoError("agreement", "Please review and accept the Customer Agreement before continuing to payment.");
      }
      const stays = await lockOpenStays(client);
      // The card is already charged: a start hour that passed while the customer paid must not lose the booking.
      const schedule = calculateBookingSchedule(guest.dates, guest.checkInTime, guest.checkOutTime, new Date(Date.now() - PAID_START_GRACE_MS), stays);
      if (!schedule) throw new PromoError("dates", scheduleError(guest));
      const pricing = priceSchedule(guest.dates, schedule);
      let promoCode: string | null = null;
      let promoId: string | null = null;
      let promoDiscountCents = 0;

      let promoReusable = false;
      let percentOff: number | null = null;
      const draftPromoCode = resolveDraftPromoCode({
        promoCode: saved.promoCode,
        payloadCode: saved.payload.code,
      });
      if (draftPromoCode) {
        const promo = await client.query<PromoRow>(
          `select id, code, "percentOff", "redeemedAt", reusable, "expiresAt"
           from "PromoCode"
           where code = $1
           for update`,
          [draftPromoCode],
        );
        const row = promo.rows[0];
        if (!row) {
          throw new PromoError("used", "That code is no longer valid. The card payment needs a refund.");
        }
        try {
          assertPromoAvailable(row);
        } catch (error) {
          if (error instanceof PromoError && (error.code === "used" || error.code === "expired")) {
            throw new PromoError(
              error.code,
              `${error.message.replace(/\.$/, "")}. The card payment needs a refund.`,
            );
          }
          throw error;
        }
        percentOff = row.percentOff;
        promoCode = row.code;
        promoId = row.id;
        promoReusable = row.reusable;
      }

      const depositPercent = saved.depositPercent ?? DEFAULT_DEPOSIT_PERCENT;
      const money = finalizeCheckoutMoney({
        pricedTotalCents: pricing.total,
        percentOff,
        depositPercent,
      });
      const totalCents = money.totalCents;
      promoDiscountCents = money.promoDiscountCents;
      // Draft totals must match the recomputed discounted rental; refuse stale full-price drafts.
      if (saved.totalCents != null && saved.totalCents !== totalCents) {
        throw new PromoError("balance", "The amount charged does not match this booking.");
      }
      const expectedDeposit = money.depositCents;
      if (chargedCents !== expectedDeposit || chargedCents !== saved.amountCents) {
        throw new PromoError("balance", "The deposit charged does not match this booking.");
      }

      const paymentStatus = chargedCents >= totalCents ? "FULLY_PAID" : "DEPOSIT_PAID";
      // Successful deposit secures the reservation — auto-confirm (no pending review).
      const bookingStatus = "CONFIRMED" as const;
      const bookingId = randomUUID();
      const reference = await insertBooking(client, {
        id: bookingId,
        guest,
        schedule,
        pricing,
        totalCents,
        depositCents: chargedCents,
        depositPercent,
        paymentStatus,
        stripeReference: paymentIntentId,
        promoCode,
        promoDiscountCents,
        status: bookingStatus,
        agreement,
      });

      await client.query(
        `insert into "PaymentRecord" (
           id, "bookingId", kind, method, status, "amountCents", currency,
           "stripePaymentIntentId", "paidAt", "idempotencyKey", "createdAt", "updatedAt"
         ) values (
           $1, $2, 'DEPOSIT', 'CARD', 'SUCCEEDED', $3, 'usd',
           $4, now(), $5, now(), now()
         )
         on conflict ("idempotencyKey") do nothing`,
        [randomUUID(), bookingId, chargedCents, paymentIntentId, `pi:${paymentIntentId}`],
      );

      if (promoId && !promoReusable) {
        const redeemed = await client.query(
          `update "PromoCode"
           set "redeemedAt" = now(), "bookingId" = $2
           where id = $1 and "redeemedAt" is null`,
          [promoId, bookingId],
        );
        if ((redeemed.rowCount ?? 0) !== 1) {
          throw new PromoError("used", "That code has already been used. The card payment needs a refund.");
        }
      }
      await client.query("commit");
      return {
        kind: "created" as const,
        reference,
        guest,
        schedule,
        totalCents,
        paymentStatus,
      };
    } catch (error) {
      await client.query("rollback").catch(() => undefined);
      if (isUniqueViolation(error)) {
        const saved = await client.query<{ reference: string }>(
          `select reference from "Booking" where "stripeReference" = $1`,
          [paymentIntentId],
        );
        if (saved.rows[0]) return { kind: "existing" as const, reference: saved.rows[0].reference };
        const byPayment = await client.query<{ reference: string }>(
          `select b.reference
           from "PaymentRecord" p
           join "Booking" b on b.id = p."bookingId"
           where p."stripePaymentIntentId" = $1
           limit 1`,
          [paymentIntentId],
        );
        if (byPayment.rows[0]) return { kind: "existing" as const, reference: byPayment.rows[0].reference };
      }
      throw error;
    }
  });

  if (created.kind === "created") {
    await notifyBookingCreatedEmails(
      created.reference,
      created.guest,
      created.schedule,
      created.totalCents,
      "CONFIRMED",
      created.paymentStatus,
    );
  }
  return { reference: created.reference };
}

type PromoRow = {
  id: string;
  code: string;
  percentOff: number;
  redeemedAt: Date | null;
  reusable: boolean;
  expiresAt: Date | null;
};

function assertPromoAvailable(promo: Pick<PromoRow, "redeemedAt" | "reusable" | "expiresAt">) {
  const rejection = checkPromoAvailability(promo);
  if (rejection) throw new PromoError(rejection.code, rejection.message);
}

async function findAvailableCode(client: pg.Client, code: string) {
  const result = await client.query<Omit<PromoRow, "id">>(
    `select code, "percentOff", "redeemedAt", reusable, "expiresAt"
     from "PromoCode"
     where code = $1`,
    [code],
  );
  const promo = result.rows[0];
  if (!promo) throw new PromoError("invalid", "That code is not valid.");
  assertPromoAvailable(promo);
  return promo;
}

async function insertBooking(
  client: pg.Client,
  input: {
    id: string;
    guest: ReturnType<typeof readGuest>;
    schedule: { checkInAt: string; checkOutAt: string };
    pricing: ReturnType<typeof calculateRentalPrice>;
    totalCents: number;
    depositCents: number;
    depositPercent: number;
    paymentStatus: "DEPOSIT_PAID" | "FULLY_PAID" | "PAID";
    stripeReference: string | null;
    promoCode: string | null;
    promoDiscountCents: number;
    status: Extract<BookingStatus, "PENDING_REVIEW" | "CONFIRMED">;
    agreement: AgreementAcceptanceRecord;
  },
) {
  const snapshot = input.pricing.lineItems.map((item) => ({
    date: toDateKey(item.date),
    amountCents: item.amount,
  }));
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const reference = `ES${randomBytes(3).toString("hex").toUpperCase()}`;
    try {
      await client.query(
        `insert into "Booking" (
           id, reference, "customerName", phone, email, "deliveryAddress", city, state, "postalCode",
           "deliveryNotes", "selectedDates", "checkInAt", "checkOutAt", "durationDays",
           "perDayPriceSnapshot", "subtotalCents", "discountCents", "totalCents",
           "depositPercentSnapshot", "depositCents",
           "paymentStatus", "stripeReference", "promoCode", "promoDiscountCents", status,
           "agreementAccepted", "agreementVersion", "agreementTitle", "agreementAcceptedAt",
           "agreementTextSnapshot", "updatedAt"
         ) values (
           $1, $2, $3, $4, $5, $6, $7, $8, $9,
           $10, $11::timestamp[], $12, $13, $14,
           $15::jsonb, $16, $17, $18,
           $19, $20,
           $21::"PaymentStatus", $22, $23, $24, $25,
           true, $26, $27, $28::timestamptz, $29, now()
         )`,
        [
          input.id,
          reference,
          `${input.guest.firstName} ${input.guest.lastName}`,
          input.guest.phone,
          input.guest.email,
          input.guest.address,
          input.guest.city,
          input.guest.state,
          input.guest.zip,
          input.guest.notes || null,
          billableDateKeys(input.guest.dates, input.schedule.checkInAt, input.schedule.checkOutAt)
            .map((date) => `${date}T12:00:00-05:00`),
          wallInstant(input.schedule.checkInAt),
          wallInstant(input.schedule.checkOutAt),
          input.pricing.lineItems.length,
          JSON.stringify(snapshot),
          input.pricing.subtotal,
          input.pricing.discount,
          input.totalCents,
          input.depositPercent,
          input.depositCents,
          input.paymentStatus,
          input.stripeReference,
          input.promoCode,
          input.promoDiscountCents,
          input.status,
          input.agreement.agreementVersion,
          input.agreement.agreementTitle,
          new Date(input.agreement.agreementAcceptedAt),
          input.agreement.agreementTextSnapshot,
        ],
      );
      return reference;
    } catch (error) {
      const constraint = typeof error === "object" && error !== null && "constraint" in error
        ? String(error.constraint)
        : "";
      if (constraint !== "Booking_reference_key") throw error;
    }
  }
  throw new Error("Could not save the booking.");
}

async function withClient<T>(run: (client: pg.Client) => Promise<T>) {
  await ensureDatabase();
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) throw new Error("DATABASE_URL is required.");
  const client = new pg.Client({
    connectionString,
    connectionTimeoutMillis: 8000,
  });
  client.on("error", () => undefined);
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end().catch(() => undefined);
  }
}

function scheduleError(guest: { checkInTime: string }) {
  if (!guest.checkInTime) return "Choose a start time.";
  return "Choose dates that are still available.";
}

async function notifyBookingCreatedEmails(
  reference: string,
  guest: ReturnType<typeof readGuest>,
  schedule: { checkInAt: string; checkOutAt: string },
  totalCents: number,
  status: Extract<BookingStatus, "PENDING_REVIEW" | "CONFIRMED">,
  paymentStatus: string,
) {
  const name = `${guest.firstName} ${guest.lastName}`;
  const address = `${guest.address}, ${guest.city}, ${guest.state} ${guest.zip}`;
  try {
    await sendBookingAlert({
      reference,
      name,
      phone: guest.phone,
      checkInAt: schedule.checkInAt,
      checkOutAt: schedule.checkOutAt,
      address,
    });
  } catch (error) {
    console.error("[booking-alert] failed after booking create", error);
  }

  try {
    await notifyBookingCreated(
      toBookingEmailPayload({
        reference,
        customerName: name,
        email: guest.email,
        phone: guest.phone,
        checkInAt: schedule.checkInAt,
        checkOutAt: schedule.checkOutAt,
        deliveryAddress: guest.address,
        city: guest.city,
        state: guest.state,
        postalCode: guest.zip,
        totalCents,
        paymentStatus,
        statusLabel: getAdminStatusLabel(status),
      }),
      {
        // $0 promo and successful deposit bookings are confirmed immediately → confirmation email.
        customerEmail: status === "CONFIRMED" ? "confirmation" : "acknowledgment",
      },
    );
  } catch (error) {
    console.error("[booking-email] failed after booking create", error);
  }
}

function isUniqueViolation(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}
