import "server-only";

import { randomBytes, randomUUID } from "node:crypto";
import type { PaymentStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import {
  bookingIsDelivered,
  sumSucceededCredits,
  summarizePaymentState,
} from "@/lib/payment-math";

export { bookingIsDelivered } from "@/lib/payment-math";

export async function listPaymentRecords(bookingId: string) {
  return prisma.paymentRecord.findMany({
    where: { bookingId },
    orderBy: { createdAt: "asc" },
    include: { recordedByAdmin: { select: { username: true } } },
  });
}

export function summarizePayments(input: {
  totalCents: number;
  depositCents: number;
  records: Parameters<typeof summarizePaymentState>[0]["records"];
  bookingStatus: string;
  legacyPaymentStatus?: string;
}) {
  const summary = summarizePaymentState(input);
  return {
    ...summary,
    paymentStatus: summary.paymentStatus as PaymentStatus,
  };
}

export async function refreshBookingPaymentStatus(bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { payments: true },
  });
  if (!booking) return null;
  const summary = summarizePayments({
    totalCents: booking.totalCents,
    depositCents: booking.depositCents,
    records: booking.payments,
    bookingStatus: booking.status,
    legacyPaymentStatus: booking.paymentStatus,
  });
  if (summary.paymentStatus !== booking.paymentStatus) {
    await prisma.booking.update({
      where: { id: bookingId },
      data: { paymentStatus: summary.paymentStatus },
    });
  }
  return summary;
}

export function newCashReceiptNumber() {
  return `CASH-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function recordCashPayment(input: {
  bookingId: string;
  amountCents: number;
  adminUserId: string;
  paidAt?: Date;
  note?: string;
  idempotencyKey?: string;
}) {
  if (!Number.isInteger(input.amountCents) || input.amountCents < 1) {
    throw new Error("Cash amount must be at least 1 cent.");
  }
  const idempotencyKey = input.idempotencyKey?.trim() || `cash:${input.bookingId}:${randomUUID()}`;

  return prisma.$transaction(async (tx) => {
    const existing = await tx.paymentRecord.findUnique({ where: { idempotencyKey } });
    if (existing) return existing;

    const booking = await tx.booking.findUnique({
      where: { id: input.bookingId },
      include: { payments: true },
    });
    if (!booking) throw new Error("Booking not found.");

    const summary = summarizePayments({
      totalCents: booking.totalCents,
      depositCents: booking.depositCents,
      records: booking.payments,
      bookingStatus: booking.status,
      legacyPaymentStatus: booking.paymentStatus,
    });
    if (input.amountCents > summary.remainingCents) {
      throw new Error(
        `Cash amount exceeds remaining balance (${summary.remainingCents} cents).`,
      );
    }

    const receipt = newCashReceiptNumber();
    const record = await tx.paymentRecord.create({
      data: {
        bookingId: booking.id,
        kind: summary.paidCents > 0 ? "BALANCE" : "DEPOSIT",
        method: "CASH",
        status: "SUCCEEDED",
        amountCents: input.amountCents,
        cashReceiptNumber: receipt,
        note: input.note?.trim().slice(0, 500) || null,
        paidAt: input.paidAt ?? new Date(),
        recordedByAdminId: input.adminUserId,
        idempotencyKey,
      },
    });

    const next = summarizePayments({
      totalCents: booking.totalCents,
      depositCents: booking.depositCents,
      records: [...booking.payments, record],
      bookingStatus: booking.status,
      legacyPaymentStatus: booking.paymentStatus,
    });
    await tx.booking.update({
      where: { id: booking.id },
      data: { paymentStatus: next.paymentStatus },
    });
    return record;
  });
}

export async function applySucceededStripePayment(input: {
  bookingId: string;
  kind: "DEPOSIT" | "BALANCE";
  method: "CARD" | "PAYMENT_LINK" | "TERMINAL";
  amountCents: number;
  stripePaymentIntentId?: string | null;
  stripeCheckoutSessionId?: string | null;
  stripeChargeId?: string | null;
  idempotencyKey: string;
  adminUserId?: string | null;
}) {
  if (!Number.isInteger(input.amountCents) || input.amountCents < 1) {
    throw new Error("Invalid payment amount.");
  }

  return prisma.$transaction(async (tx) => {
    const byKey = await tx.paymentRecord.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (byKey) return { record: byKey, duplicate: true as const };

    if (input.stripePaymentIntentId) {
      const byPi = await tx.paymentRecord.findUnique({
        where: { stripePaymentIntentId: input.stripePaymentIntentId },
      });
      if (byPi) return { record: byPi, duplicate: true as const };
    }
    if (input.stripeCheckoutSessionId) {
      const bySession = await tx.paymentRecord.findUnique({
        where: { stripeCheckoutSessionId: input.stripeCheckoutSessionId },
      });
      if (bySession?.status === "SUCCEEDED") {
        return { record: bySession, duplicate: true as const };
      }
      if (bySession?.status === "PENDING") {
        const booking = await tx.booking.findUnique({
          where: { id: input.bookingId },
          include: { payments: true },
        });
        if (!booking) throw new Error("Booking not found.");
        const others = booking.payments.filter((row) => row.id !== bySession.id);
        const summary = summarizePayments({
          totalCents: booking.totalCents,
          depositCents: booking.depositCents,
          records: others,
          bookingStatus: booking.status,
          legacyPaymentStatus: booking.paymentStatus,
        });
        if (input.amountCents > summary.remainingCents) {
          throw new Error("Payment exceeds remaining balance.");
        }
        const record = await tx.paymentRecord.update({
          where: { id: bySession.id },
          data: {
            status: "SUCCEEDED",
            amountCents: input.amountCents,
            stripePaymentIntentId: input.stripePaymentIntentId ?? bySession.stripePaymentIntentId,
            stripeChargeId: input.stripeChargeId ?? null,
            paidAt: new Date(),
            idempotencyKey: input.idempotencyKey,
          },
        });
        const next = summarizePayments({
          totalCents: booking.totalCents,
          depositCents: booking.depositCents,
          records: [...others, record],
          bookingStatus: booking.status,
          legacyPaymentStatus: booking.paymentStatus,
        });
        await tx.booking.update({
          where: { id: booking.id },
          data: {
            paymentStatus: next.paymentStatus,
            stripeReference: booking.stripeReference ?? input.stripePaymentIntentId ?? undefined,
          },
        });
        return { record, duplicate: false as const };
      }
    }

    const booking = await tx.booking.findUnique({
      where: { id: input.bookingId },
      include: { payments: true },
    });
    if (!booking) throw new Error("Booking not found.");

    const summary = summarizePayments({
      totalCents: booking.totalCents,
      depositCents: booking.depositCents,
      records: booking.payments.filter((row) => row.status === "SUCCEEDED"),
      bookingStatus: booking.status,
      legacyPaymentStatus: booking.paymentStatus,
    });
    if (input.amountCents > summary.remainingCents) {
      throw new Error("Payment exceeds remaining balance.");
    }

    const record = await tx.paymentRecord.create({
      data: {
        bookingId: booking.id,
        kind: input.kind,
        method: input.method,
        status: "SUCCEEDED",
        amountCents: input.amountCents,
        stripePaymentIntentId: input.stripePaymentIntentId ?? null,
        stripeCheckoutSessionId: input.stripeCheckoutSessionId ?? null,
        stripeChargeId: input.stripeChargeId ?? null,
        paidAt: new Date(),
        recordedByAdminId: input.adminUserId ?? null,
        idempotencyKey: input.idempotencyKey,
      },
    });

    const next = summarizePayments({
      totalCents: booking.totalCents,
      depositCents: booking.depositCents,
      records: [...booking.payments.filter((row) => row.status === "SUCCEEDED"), record],
      bookingStatus: booking.status,
      legacyPaymentStatus: booking.paymentStatus,
    });
    await tx.booking.update({
      where: { id: booking.id },
      data: {
        paymentStatus: next.paymentStatus,
        stripeReference: booking.stripeReference ?? input.stripePaymentIntentId ?? undefined,
      },
    });
    return { record, duplicate: false as const };
  });
}

/**
 * Record an out-of-band on-site card / Tap to Pay collection done outside this web app.
 * Credits the remaining balance (or a positive partial) as TERMINAL — never invents Stripe success.
 */
export async function recordOutOfBandCardPayment(input: {
  bookingId: string;
  adminUserId: string;
  amountCents?: number;
  note?: string;
  idempotencyKey?: string;
  markFullyPaid?: boolean;
}) {
  const idempotencyKey =
    input.idempotencyKey?.trim()
    || `oob-card:${input.bookingId}:${input.markFullyPaid ? "full" : "partial"}:${randomUUID()}`;

  return prisma.$transaction(async (tx) => {
    const existing = await tx.paymentRecord.findUnique({ where: { idempotencyKey } });
    if (existing) return existing;

    const booking = await tx.booking.findUnique({
      where: { id: input.bookingId },
      include: { payments: true },
    });
    if (!booking) throw new Error("Booking not found.");

    const summary = summarizePayments({
      totalCents: booking.totalCents,
      depositCents: booking.depositCents,
      records: booking.payments,
      bookingStatus: booking.status,
      legacyPaymentStatus: booking.paymentStatus,
    });
    if (summary.remainingCents < 1) {
      throw new Error("This booking has no remaining balance.");
    }

    const amountCents = input.markFullyPaid
      ? summary.remainingCents
      : (input.amountCents ?? summary.remainingCents);
    if (!Number.isInteger(amountCents) || amountCents < 1) {
      throw new Error("Amount must be at least 1 cent.");
    }
    if (amountCents > summary.remainingCents) {
      throw new Error(`Amount exceeds remaining balance (${summary.remainingCents} cents).`);
    }

    const record = await tx.paymentRecord.create({
      data: {
        bookingId: booking.id,
        kind: summary.paidCents > 0 ? "BALANCE" : "DEPOSIT",
        method: "TERMINAL",
        status: "SUCCEEDED",
        amountCents,
        note:
          input.note?.trim().slice(0, 500)
          || "Out-of-band Tap to Pay / on-site card collected outside web app; admin marked paid.",
        paidAt: new Date(),
        recordedByAdminId: input.adminUserId,
        idempotencyKey,
      },
    });

    const next = summarizePayments({
      totalCents: booking.totalCents,
      depositCents: booking.depositCents,
      records: [...booking.payments, record],
      bookingStatus: booking.status,
      legacyPaymentStatus: booking.paymentStatus,
    });
    await tx.booking.update({
      where: { id: booking.id },
      data: { paymentStatus: next.paymentStatus },
    });
    return record;
  });
}

export async function recordRefund(input: {
  bookingId: string;
  amountCents: number;
  adminUserId: string;
  stripePaymentIntentId?: string | null;
  note?: string;
  idempotencyKey?: string;
}) {
  if (!Number.isInteger(input.amountCents) || input.amountCents < 1) {
    throw new Error("Refund amount must be at least 1 cent.");
  }
  const idempotencyKey = input.idempotencyKey?.trim() || `refund:${input.bookingId}:${randomUUID()}`;

  return prisma.$transaction(async (tx) => {
    const existing = await tx.paymentRecord.findUnique({ where: { idempotencyKey } });
    if (existing) return existing;

    const booking = await tx.booking.findUnique({
      where: { id: input.bookingId },
      include: { payments: true },
    });
    if (!booking) throw new Error("Booking not found.");
    const { netPaidCents } = sumSucceededCredits(booking.payments);
    if (input.amountCents > netPaidCents) {
      throw new Error("Refund exceeds net amount paid.");
    }

    const record = await tx.paymentRecord.create({
      data: {
        bookingId: booking.id,
        kind: "REFUND",
        method: "CARD",
        status: "SUCCEEDED",
        amountCents: input.amountCents,
        stripePaymentIntentId: input.stripePaymentIntentId ?? null,
        note: input.note?.trim().slice(0, 500) || null,
        paidAt: new Date(),
        recordedByAdminId: input.adminUserId,
        idempotencyKey,
      },
    });

    const next = summarizePayments({
      totalCents: booking.totalCents,
      depositCents: booking.depositCents,
      records: [...booking.payments, record],
      bookingStatus: booking.status,
      legacyPaymentStatus: booking.paymentStatus,
    });
    await tx.booking.update({
      where: { id: booking.id },
      data: { paymentStatus: next.paymentStatus },
    });
    return record;
  });
}
