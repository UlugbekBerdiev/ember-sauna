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

  it("moves an awaiting booking to active when delivered", () => {
    expect(transitionBookingStatus("CONFIRMED", "MARK_DELIVERED")).toBe("ACTIVE_ON_SITE");
    expect(transitionBookingStatus("AWAITING_DELIVERY", "MARK_DELIVERED")).toBe("ACTIVE_ON_SITE");
  });

  it("moves an active booking to completed when picked up", () => {
    expect(transitionBookingStatus("ACTIVE_ON_SITE", "MARK_PICKED_UP")).toBe("COMPLETED");
  });

  it("supports cancellation before completion, including pending review", () => {
    expect(transitionBookingStatus("PENDING_REVIEW", "CANCEL")).toBe("CANCELED");
    expect(transitionBookingStatus("CONFIRMED", "CANCEL")).toBe("CANCELED");
    expect(transitionBookingStatus("ACTIVE_ON_SITE", "CANCEL")).toBe("CANCELED");
    expect(() => transitionBookingStatus("COMPLETED", "CANCEL")).toThrow();
    expect(() => transitionBookingStatus("CANCELED", "MARK_DELIVERED")).toThrow();
    expect(() => transitionBookingStatus("REJECTED", "CANCEL")).toThrow();
  });

  it("labels review and delivery statuses for admin", () => {
    expect(getAdminStatusLabel("PENDING_REVIEW")).toBe("Pending review");
    expect(getAdminStatusLabel("CONFIRMED")).toBe("Awaiting delivery");
    expect(getAdminStatusLabel("REJECTED")).toBe("Rejected");
    expect(getAdminStatusLabel("ACTIVE_ON_SITE")).toBe("Active on site");
  });

  it("frees availability after cancel, reject, or completed pickup", () => {
    expect(holdsAvailability("PENDING_REVIEW")).toBe(true);
    expect(holdsAvailability("CONFIRMED")).toBe(true);
    expect(holdsAvailability("AWAITING_DELIVERY")).toBe(true);
    expect(holdsAvailability("ACTIVE_ON_SITE")).toBe(true);
    expect(holdsAvailability("CANCELED")).toBe(false);
    expect(holdsAvailability("REJECTED")).toBe(false);
    expect(holdsAvailability("COMPLETED")).toBe(false);
  });
});
