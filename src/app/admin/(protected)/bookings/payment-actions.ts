"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-session";
import { prisma } from "@/lib/db";
import {
  listPaymentRecords,
  recordCashPayment,
  recordOutOfBandCardPayment,
  recordRefund,
  refreshBookingPaymentStatus,
  summarizePayments,
} from "@/lib/payment-ledger";
import { getStripe } from "@/lib/stripe-server";
import { sendBalancePaymentLinkSms } from "@/lib/booking-alert";
import { formatCurrency } from "@/lib/pricing";

function revalidateBooking(bookingId: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/payments");
  revalidatePath(`/admin/bookings/${bookingId}`);
}

export async function recordCashAction(
  bookingId: string,
  formData: FormData,
) {
  const admin = await requireAdmin();
  const amountDollars = String(formData.get("amount") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const paidAtRaw = String(formData.get("paidAt") ?? "").trim();
  const amountCents = Math.round(Number(amountDollars) * 100);
  if (!Number.isFinite(amountCents) || amountCents < 1) {
    throw new Error("Enter a valid cash amount.");
  }
  const paidAt = paidAtRaw ? new Date(paidAtRaw) : new Date();
  if (Number.isNaN(paidAt.getTime())) throw new Error("Enter a valid payment date.");

  await recordCashPayment({
    bookingId,
    amountCents,
    adminUserId: admin.id,
    paidAt,
    note,
  });
  revalidateBooking(bookingId);
}

export async function sendBalancePaymentLinkAction(bookingId: string) {
  const admin = await requireAdmin();
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { payments: true },
  });
  if (!booking) notFound();

  const summary = summarizePayments({
    totalCents: booking.totalCents,
    depositCents: booking.depositCents,
    records: booking.payments,
    bookingStatus: booking.status,
    legacyPaymentStatus: booking.paymentStatus,
  });
  if (summary.remainingCents < 50) {
    throw new Error("No remaining balance to collect by card.");
  }

  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host")?.split(",")[0]?.trim()
    || headerStore.get("host")
    || "www.mobilesaunarent.com";
  const proto = headerStore.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  const successUrl = `${proto}://${host}/book/confirmation?reference=${encodeURIComponent(booking.reference)}&balance=1`;
  const cancelUrl = `${proto}://${host}/admin/bookings/${booking.id}`;

  const stripe = await getStripe();
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: booking.email,
    client_reference_id: booking.id,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: summary.remainingCents,
          product_data: {
            name: `Ember Sauna balance — ${booking.reference}`,
            description: `Remaining balance for booking ${booking.reference}`,
          },
        },
      },
    ],
    metadata: {
      purpose: "balance",
      bookingId: booking.id,
      bookingReference: booking.reference,
      adminUserId: admin.id,
    },
    payment_intent_data: {
      metadata: {
        purpose: "balance",
        bookingId: booking.id,
        method: "PAYMENT_LINK",
      },
    },
    success_url: successUrl,
    cancel_url: cancelUrl,
  });

  if (!session.url) throw new Error("Stripe did not return a payment link.");

  const amountLabel = formatCurrency(summary.remainingCents);
  await prisma.paymentRecord.create({
    data: {
      bookingId: booking.id,
      kind: "BALANCE",
      method: "PAYMENT_LINK",
      status: "PENDING",
      amountCents: summary.remainingCents,
      stripeCheckoutSessionId: session.id,
      recordedByAdminId: admin.id,
      idempotencyKey: `link-pending:${session.id}`,
      note: `Balance payment link: ${session.url}`,
    },
  });

  let emailSent = false;
  let smsSent = false;

  // Customer email with the Checkout URL (Resend).
  try {
    const { Resend } = await import("resend");
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const from = process.env.RESEND_FROM_EMAIL?.trim();
    if (apiKey && from) {
      const resend = new Resend(apiKey);
      const result = await resend.emails.send({
        from,
        to: booking.email,
        subject: `Balance due for Ember Sauna booking ${booking.reference}`,
        text: [
          `Hi ${booking.customerName},`,
          "",
          `Your remaining balance of ${amountLabel} is ready to pay.`,
          `Pay securely here: ${session.url}`,
          "",
          "Ember Sauna Co.",
        ].join("\n"),
      });
      emailSent = !result.error;
      if (result.error) console.error("[balance-link] customer email failed", result.error);
    }
  } catch (error) {
    console.error("[balance-link] customer email failed", error);
  }

  // Customer SMS with the same Checkout URL when Twilio is configured.
  try {
    const sms = await sendBalancePaymentLinkSms({
      phone: booking.phone,
      reference: booking.reference,
      amountLabel,
      checkoutUrl: session.url,
    });
    smsSent = sms.sent;
  } catch (error) {
    console.error("[balance-link] customer SMS failed", error);
  }

  revalidateBooking(bookingId);
  return {
    url: session.url,
    amountCents: summary.remainingCents,
    emailSent,
    smsSent,
    customerEmail: booking.email,
    customerPhone: booking.phone,
  };
}

export async function issueRefundAction(bookingId: string, formData: FormData) {
  const admin = await requireAdmin();
  const amountDollars = String(formData.get("amount") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const amountCents = Math.round(Number(amountDollars) * 100);
  if (!Number.isFinite(amountCents) || amountCents < 1) {
    throw new Error("Enter a valid refund amount.");
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { payments: { where: { status: "SUCCEEDED", kind: { in: ["DEPOSIT", "BALANCE"] } }, orderBy: { createdAt: "asc" } } },
  });
  if (!booking) notFound();

  const cardPayment = booking.payments.find((row) => row.stripePaymentIntentId);
  if (cardPayment?.stripePaymentIntentId) {
    const stripe = await getStripe();
    await stripe.refunds.create({
      payment_intent: cardPayment.stripePaymentIntentId,
      amount: amountCents,
      reason: "requested_by_customer",
    });
  }

  await recordRefund({
    bookingId,
    amountCents,
    adminUserId: admin.id,
    stripePaymentIntentId: cardPayment?.stripePaymentIntentId ?? null,
    note: note || "Admin refund",
    idempotencyKey: `refund:${bookingId}:${amountCents}:${Date.now()}`,
  });
  revalidateBooking(bookingId);
}

/**
 * v1: Tap to Pay / on-site card is collected outside this web app.
 * After Ulugbek collects payment on the phone (or elsewhere), mark the remaining balance fully paid here.
 * Does not call Stripe Terminal and never fakes a Stripe charge.
 */
export async function markFullyPaidOutOfBandAction(bookingId: string) {
  const admin = await requireAdmin();
  await recordOutOfBandCardPayment({
    bookingId,
    adminUserId: admin.id,
    markFullyPaid: true,
    note: "Manual Fully Paid after out-of-band Tap to Pay / on-site card (no native iOS Terminal in v1).",
    idempotencyKey: `oob-full:${bookingId}:${admin.id}:${Date.now()}`,
  });
  revalidateBooking(bookingId);
}

export async function getBookingPaymentHistoryAction(bookingId: string) {
  await requireAdmin();
  await refreshBookingPaymentStatus(bookingId);
  return listPaymentRecords(bookingId);
}
