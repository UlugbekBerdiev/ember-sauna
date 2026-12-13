import type { BookingStatus } from "@/generated/prisma/enums";

export type BookingAction =
  | "APPROVE"
  | "REJECT"
  | "SCHEDULE_DELIVERY"
  | "MARK_OUT_FOR_DELIVERY"
  | "MARK_DELIVERED"
  | "MARK_PICKED_UP"
  | "CANCEL";

const transitions: Record<BookingAction, Partial<Record<BookingStatus, BookingStatus>>> = {
  APPROVE: {
    PENDING_REVIEW: "CONFIRMED",
  },
  REJECT: {
    PENDING_REVIEW: "REJECTED",
  },
  SCHEDULE_DELIVERY: {
    CONFIRMED: "SCHEDULED_FOR_DELIVERY",
    AWAITING_DELIVERY: "SCHEDULED_FOR_DELIVERY",
  },
  MARK_OUT_FOR_DELIVERY: {
    CONFIRMED: "OUT_FOR_DELIVERY",
    AWAITING_DELIVERY: "OUT_FOR_DELIVERY",
    SCHEDULED_FOR_DELIVERY: "OUT_FOR_DELIVERY",
  },
  MARK_DELIVERED: {
    CONFIRMED: "DELIVERED_SETUP_COMPLETED",
    AWAITING_DELIVERY: "DELIVERED_SETUP_COMPLETED",
    SCHEDULED_FOR_DELIVERY: "DELIVERED_SETUP_COMPLETED",
    OUT_FOR_DELIVERY: "DELIVERED_SETUP_COMPLETED",
    // Legacy path: older admin UIs moved straight to ACTIVE_ON_SITE.
  },
  MARK_PICKED_UP: {
    DELIVERED_SETUP_COMPLETED: "COMPLETED",
    ACTIVE_ON_SITE: "COMPLETED",
  },
  CANCEL: {
    PENDING_REVIEW: "CANCELED",
    CONFIRMED: "CANCELED",
    AWAITING_DELIVERY: "CANCELED",
    SCHEDULED_FOR_DELIVERY: "CANCELED",
    OUT_FOR_DELIVERY: "CANCELED",
    DELIVERED_SETUP_COMPLETED: "CANCELED",
    ACTIVE_ON_SITE: "CANCELED",
  },
};

export function transitionBookingStatus(
  currentStatus: BookingStatus,
  action: BookingAction,
) {
  const nextStatus = transitions[action][currentStatus];
  if (!nextStatus) {
    throw new Error(`Action ${action} is not allowed from ${currentStatus}.`);
  }
  return nextStatus;
}

export function getAdminStatusLabel(status: BookingStatus) {
  const labels: Record<BookingStatus, string> = {
    PENDING_REVIEW: "Pending review",
    CONFIRMED: "Booking Confirmed",
    AWAITING_DELIVERY: "Scheduled for Delivery",
    SCHEDULED_FOR_DELIVERY: "Scheduled for Delivery",
    OUT_FOR_DELIVERY: "Out for Delivery",
    DELIVERED_SETUP_COMPLETED: "Delivered/Setup Completed",
    ACTIVE_ON_SITE: "Rental Active",
    COMPLETED: "Rental Completed",
    CANCELED: "Canceled",
    REJECTED: "Rejected",
  };
  return labels[status];
}

/** Statuses that no longer occupy the sauna / block public availability. */
export const CLOSED_BOOKING_STATUSES = ["CANCELED", "REJECTED", "COMPLETED"] as const satisfies readonly BookingStatus[];

export function isClosedBookingStatus(status: BookingStatus) {
  return (CLOSED_BOOKING_STATUSES as readonly BookingStatus[]).includes(status);
}

export function holdsAvailability(status: BookingStatus) {
  return !isClosedBookingStatus(status);
}

export function deliveryWorkflowSteps(status: BookingStatus) {
  return [
    { id: "confirmed", label: "Booking Confirmed", done: !["PENDING_REVIEW", "REJECTED", "CANCELED"].includes(status) || status === "CONFIRMED", current: status === "CONFIRMED" },
    { id: "scheduled", label: "Scheduled for Delivery", done: ["SCHEDULED_FOR_DELIVERY", "OUT_FOR_DELIVERY", "DELIVERED_SETUP_COMPLETED", "ACTIVE_ON_SITE", "COMPLETED"].includes(status) || status === "AWAITING_DELIVERY", current: status === "SCHEDULED_FOR_DELIVERY" || status === "AWAITING_DELIVERY" },
    { id: "out", label: "Out for Delivery", done: ["OUT_FOR_DELIVERY", "DELIVERED_SETUP_COMPLETED", "ACTIVE_ON_SITE", "COMPLETED"].includes(status), current: status === "OUT_FOR_DELIVERY" },
    { id: "delivered", label: "Delivered/Setup Completed", done: ["DELIVERED_SETUP_COMPLETED", "ACTIVE_ON_SITE", "COMPLETED"].includes(status), current: status === "DELIVERED_SETUP_COMPLETED" },
    { id: "active", label: "Rental Active", done: ["ACTIVE_ON_SITE", "COMPLETED"].includes(status), current: status === "ACTIVE_ON_SITE" },
    { id: "completed", label: "Rental Completed", done: status === "COMPLETED", current: status === "COMPLETED" },
  ];
}
