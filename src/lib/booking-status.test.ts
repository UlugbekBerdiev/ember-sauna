import { describe, expect, it } from "vitest";
import {
  getAdminStatusLabel,
  holdsAvailability,
  transitionBookingStatus,
} from "./booking-status";

describe("booking status transitions", () => {
  it("approves or rejects a pending review booking", () => {
    expect(transitionBookingStatus("PENDING_REVIEW", "APPROVE")).toBe("CONFIRMED");
    expect(transitionBookingStatus("PENDING_REVIEW", "REJECT")).toBe("REJECTED");
    expect(() => transitionBookingStatus("CONFIRMED", "APPROVE")).toThrow();
  });

  it("supports scheduled and out-for-delivery steps", () => {
    expect(transitionBookingStatus("CONFIRMED", "SCHEDULE_DELIVERY")).toBe("SCHEDULED_FOR_DELIVERY");
    expect(transitionBookingStatus("SCHEDULED_FOR_DELIVERY", "MARK_OUT_FOR_DELIVERY")).toBe(
      "OUT_FOR_DELIVERY",
    );
  });

  it("marks delivered/setup without implying paid", () => {
    expect(transitionBookingStatus("CONFIRMED", "MARK_DELIVERED")).toBe("DELIVERED_SETUP_COMPLETED");
    expect(transitionBookingStatus("OUT_FOR_DELIVERY", "MARK_DELIVERED")).toBe(
      "DELIVERED_SETUP_COMPLETED",
    );
    expect(transitionBookingStatus("AWAITING_DELIVERY", "MARK_DELIVERED")).toBe(
      "DELIVERED_SETUP_COMPLETED",
    );
  });

  it("moves a delivered booking to completed when picked up", () => {
    expect(transitionBookingStatus("DELIVERED_SETUP_COMPLETED", "MARK_PICKED_UP")).toBe("COMPLETED");
    expect(transitionBookingStatus("ACTIVE_ON_SITE", "MARK_PICKED_UP")).toBe("COMPLETED");
  });

  it("supports cancellation before completion, including pending review", () => {
    expect(transitionBookingStatus("PENDING_REVIEW", "CANCEL")).toBe("CANCELED");
    expect(transitionBookingStatus("CONFIRMED", "CANCEL")).toBe("CANCELED");
    expect(transitionBookingStatus("ACTIVE_ON_SITE", "CANCEL")).toBe("CANCELED");
    expect(transitionBookingStatus("OUT_FOR_DELIVERY", "CANCEL")).toBe("CANCELED");
    expect(() => transitionBookingStatus("COMPLETED", "CANCEL")).toThrow();
    expect(() => transitionBookingStatus("CANCELED", "MARK_DELIVERED")).toThrow();
    expect(() => transitionBookingStatus("REJECTED", "CANCEL")).toThrow();
  });

  it("labels review and delivery statuses for admin", () => {
    expect(getAdminStatusLabel("PENDING_REVIEW")).toBe("Pending review");
    expect(getAdminStatusLabel("CONFIRMED")).toBe("Booking Confirmed");
    expect(getAdminStatusLabel("REJECTED")).toBe("Rejected");
    expect(getAdminStatusLabel("ACTIVE_ON_SITE")).toBe("Rental Active");
    expect(getAdminStatusLabel("DELIVERED_SETUP_COMPLETED")).toBe("Delivered/Setup Completed");
    expect(getAdminStatusLabel("COMPLETED")).toBe("Rental Completed");
  });

  it("frees availability after cancel, reject, or completed pickup", () => {
    expect(holdsAvailability("PENDING_REVIEW")).toBe(true);
    expect(holdsAvailability("CONFIRMED")).toBe(true);
    expect(holdsAvailability("AWAITING_DELIVERY")).toBe(true);
    expect(holdsAvailability("SCHEDULED_FOR_DELIVERY")).toBe(true);
    expect(holdsAvailability("OUT_FOR_DELIVERY")).toBe(true);
    expect(holdsAvailability("DELIVERED_SETUP_COMPLETED")).toBe(true);
    expect(holdsAvailability("ACTIVE_ON_SITE")).toBe(true);
    expect(holdsAvailability("CANCELED")).toBe(false);
    expect(holdsAvailability("REJECTED")).toBe(false);
    expect(holdsAvailability("COMPLETED")).toBe(false);
  });
});
