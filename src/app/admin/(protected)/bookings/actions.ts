"use server";

import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import type { BookingAction } from "@/lib/booking-status";
import {
  getAdminStatusLabel,
  transitionBookingStatus,
} from "@/lib/booking-status";
import {
  notifyBookingCanceled,
  notifyBookingConfirmed,
  notifyBookingRejected,
  toBookingEmailPayload,
} from "@/lib/booking-email";
import { requireAdmin } from "@/lib/admin-session";
import { prisma } from "@/lib/db";

export async function updateBookingStatusAction(
  bookingId: string,
  action: BookingAction,
) {
  const admin = await requireAdmin();
  const notified = await prisma.$transaction(async (transaction) => {
    const booking = await transaction.booking.findUnique({
      where: { id: bookingId },
    });
    if (!booking) notFound();
    const nextStatus = transitionBookingStatus(booking.status, action);
    const updated = await transaction.booking.updateMany({
      where: { id: bookingId, status: booking.status },
      data: { status: nextStatus },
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
