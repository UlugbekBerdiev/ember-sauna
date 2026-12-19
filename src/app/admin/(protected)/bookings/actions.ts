"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import type { BookingAction } from "@/lib/booking-status";
import {
  getAdminStatusLabel,
  transitionBookingStatus,
} from "@/lib/booking-status";
import {
  ensureAgreementInviteToken,
  markAgreementInviteSent,
  sendAgreementInviteEmail,
} from "@/lib/agreement-invite";
import {
  notifyBookingCanceled,
  notifyBookingConfirmed,
  notifyBookingRejected,
  toBookingEmailPayload,
} from "@/lib/booking-email";
import { requireAdmin } from "@/lib/admin-session";
import { prisma } from "@/lib/db";
import { bookingIsDelivered, summarizePayments } from "@/lib/payment-ledger";

export async function updateBookingStatusAction(
  bookingId: string,
  action: BookingAction,
) {
  const admin = await requireAdmin();
  const notified = await prisma.$transaction(async (transaction) => {
    const booking = await transaction.booking.findUnique({
      where: { id: bookingId },
      include: { payments: true },
    });
    if (!booking) notFound();
    const nextStatus = transitionBookingStatus(booking.status, action);
    let nextPaymentStatus = booking.paymentStatus;
    if (bookingIsDelivered(nextStatus) && !bookingIsDelivered(booking.status)) {
      nextPaymentStatus = summarizePayments({
        totalCents: booking.totalCents,
        depositCents: booking.depositCents,
        records: booking.payments,
        bookingStatus: nextStatus,
        legacyPaymentStatus: booking.paymentStatus,
      }).paymentStatus;
    }
    const updated = await transaction.booking.updateMany({
      where: { id: bookingId, status: booking.status },
      data: { status: nextStatus, paymentStatus: nextPaymentStatus },
    });
    if (updated.count !== 1) {
      throw new Error("Booking status changed in another session. Refresh and try again.");
    }
    await transaction.auditLog.create({
      data: {
        bookingId,
        adminUserId: admin.id,
        previousStatus: booking.status,
        newStatus: nextStatus,
      },
    });
    return {
      action,
      booking: {
        ...booking,
        status: nextStatus,
        paymentStatus: nextPaymentStatus,
      },
    };
  });

  const payload = toBookingEmailPayload({
    reference: notified.booking.reference,
    customerName: notified.booking.customerName,
    email: notified.booking.email,
    phone: notified.booking.phone,
    checkInAt: notified.booking.checkInAt,
    checkOutAt: notified.booking.checkOutAt,
    deliveryAddress: notified.booking.deliveryAddress,
    city: notified.booking.city,
    state: notified.booking.state,
    postalCode: notified.booking.postalCode,
    totalCents: notified.booking.totalCents,
    paymentStatus: notified.booking.paymentStatus,
    statusLabel: getAdminStatusLabel(notified.booking.status),
  });

  try {
    if (notified.action === "APPROVE") {
      await notifyBookingConfirmed(payload);
    } else if (notified.action === "REJECT") {
      await notifyBookingRejected(payload);
    } else if (notified.action === "CANCEL") {
      await notifyBookingCanceled(payload);
    }
  } catch (error) {
    console.error("[booking-email] post-status notification failed", error);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/bookings");
  revalidatePath(`/admin/bookings/${bookingId}`);
}

export async function sendAgreementInviteAction(bookingId: string) {
  await requireAdmin();
  const invite = await ensureAgreementInviteToken(bookingId);
  if (!invite) notFound();
  if (invite.alreadyAccepted) {
    revalidatePath(`/admin/bookings/${bookingId}`);
    return;
  }
  const token = invite.agreementInviteToken;
  if (!token) throw new Error("Could not create an agreement invite link.");

  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host")?.split(",")[0]?.trim()
    || headerStore.get("host")
    || "www.mobilesaunarent.com";
  const proto = headerStore.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  const inviteUrl = `${proto}://${host}/agreement/invite/${token}`;

  const sent = await sendAgreementInviteEmail({
    to: invite.email,
    customerName: invite.customerName,
    reference: invite.reference,
    inviteUrl,
  });
  if (sent.sent) {
    await markAgreementInviteSent(bookingId);
  } else if (sent.skipped !== "unconfigured") {
    throw new Error(sent.error || "The agreement email could not be sent.");
  } else {
    // Still mark sent-at when email is unconfigured so admin can copy the link.
    await markAgreementInviteSent(bookingId);
  }

  revalidatePath(`/admin/bookings/${bookingId}`);
}
