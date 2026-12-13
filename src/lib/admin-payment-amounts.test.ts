import { describe, expect, it } from "vitest";
import {
  describeAdminPaymentAmounts,
  inferPaymentAmountsFromBooking,
} from "./payment-math";

describe("admin payment amount display", () => {
  it("keeps deposit received separate from rental total", () => {
    const amounts = describeAdminPaymentAmounts({
      totalCents: 35000,
      depositCents: 10500,
      netPaidCents: 10500,
      remainingCents: 24500,
    });
    expect(amounts.netPaidCents).toBe(10500);
    expect(amounts.remainingCents).toBe(24500);
    expect(amounts.totalCents).toBe(35000);
    expect(amounts.hasBalanceDue).toBe(true);
    expect(amounts.unpaid).toBe(false);
  });

  it("infers Deposit Paid list amounts from booking columns without ledger", () => {
    const amounts = inferPaymentAmountsFromBooking({
      totalCents: 35000,
      depositCents: 10500,
      paymentStatus: "DEPOSIT_PAID",
    });
    expect(amounts.netPaidCents).toBe(10500);
    expect(amounts.remainingCents).toBe(24500);
    expect(amounts.totalCents).toBe(35000);
  });

  it("shows fully paid as total received with nothing remaining", () => {
    const amounts = inferPaymentAmountsFromBooking({
      totalCents: 35000,
      depositCents: 10500,
      paymentStatus: "FULLY_PAID",
    });
    expect(amounts.netPaidCents).toBe(35000);
    expect(amounts.remainingCents).toBe(0);
    expect(amounts.hasBalanceDue).toBe(false);
  });
});
