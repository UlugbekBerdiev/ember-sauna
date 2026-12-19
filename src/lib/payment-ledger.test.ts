import { describe, expect, it } from "vitest";
import { summarizePaymentState } from "./payment-math";

describe("summarizePaymentState", () => {
  it("ignores pending payment-link rows when computing remaining balance", () => {
    const summary = summarizePaymentState({
      totalCents: 40000,
      depositCents: 12000,
      bookingStatus: "DELIVERED_SETUP_COMPLETED",
      records: [
        { kind: "DEPOSIT", status: "SUCCEEDED", amountCents: 12000 },
        { kind: "BALANCE", status: "PENDING", amountCents: 28000 },
        { kind: "BALANCE", status: "SUCCEEDED", amountCents: 10000 },
      ],
    });
    expect(summary.netPaidCents).toBe(22000);
    expect(summary.remainingCents).toBe(18000);
    expect(summary.paymentStatus).toBe("PARTIALLY_PAID");
  });

  it("tracks the required multi-partial path to Fully Paid", () => {
    const summary = summarizePaymentState({
      totalCents: 40000,
      depositCents: 12000,
      bookingStatus: "DELIVERED_SETUP_COMPLETED",
      records: [
        { kind: "DEPOSIT", status: "SUCCEEDED", amountCents: 12000 },
        { kind: "BALANCE", status: "SUCCEEDED", amountCents: 10000 },
        { kind: "BALANCE", status: "SUCCEEDED", amountCents: 18000 },
      ],
    });
    expect(summary.remainingCents).toBe(0);
    expect(summary.fullyPaid).toBe(true);
    expect(summary.paymentStatus).toBe("FULLY_PAID");
  });
});
