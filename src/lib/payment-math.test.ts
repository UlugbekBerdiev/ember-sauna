import { describe, expect, it } from "vitest";
import {
  calculateDepositCents,
  calculateRemainingCents,
  derivePaymentStatus,
  sumSucceededCredits,
} from "./payment-math";

describe("deposit math", () => {
  it("takes 30% of the final discounted total in cents", () => {
    expect(calculateDepositCents(40000, 30)).toBe(12000);
    expect(calculateDepositCents(10000, 30)).toBe(3000);
  });

  it("never exceeds the total and leaves a remainder when percent < 100", () => {
    expect(calculateDepositCents(100, 100)).toBe(100);
    expect(calculateDepositCents(3, 90)).toBe(2);
  });
});

describe("multi-partial ledger scenario", () => {
  it("tracks $400 → $120 deposit → $100 cash → $180 card → Fully Paid", () => {
    const totalCents = 40000;
    const depositCents = calculateDepositCents(totalCents, 30);
    expect(depositCents).toBe(12000);

    const afterDeposit = [
      { kind: "DEPOSIT" as const, status: "SUCCEEDED" as const, amountCents: 12000 },
    ];
    expect(sumSucceededCredits(afterDeposit).netPaidCents).toBe(12000);
    expect(derivePaymentStatus({ totalCents, depositCents, records: afterDeposit })).toBe(
      "DEPOSIT_PAID",
    );
    expect(calculateRemainingCents(totalCents, 12000)).toBe(28000);

    const afterCash = [
      ...afterDeposit,
      { kind: "BALANCE" as const, status: "SUCCEEDED" as const, amountCents: 10000 },
    ];
    expect(
      derivePaymentStatus({
        totalCents,
        depositCents,
        records: afterCash,
        delivered: true,
      }),
    ).toBe("PARTIALLY_PAID");
    expect(calculateRemainingCents(totalCents, sumSucceededCredits(afterCash).netPaidCents)).toBe(
      18000,
    );

    const afterCard = [
      ...afterCash,
      { kind: "BALANCE" as const, status: "SUCCEEDED" as const, amountCents: 18000 },
    ];
    expect(
      derivePaymentStatus({
        totalCents,
        depositCents,
        records: afterCard,
        delivered: true,
      }),
    ).toBe("FULLY_PAID");
    expect(calculateRemainingCents(totalCents, sumSucceededCredits(afterCard).netPaidCents)).toBe(0);
  });

  it("marks balance due after delivery when only the deposit is paid", () => {
    const records = [{ kind: "DEPOSIT" as const, status: "SUCCEEDED" as const, amountCents: 12000 }];
    expect(
      derivePaymentStatus({
        totalCents: 40000,
        depositCents: 12000,
        records,
        delivered: true,
      }),
    ).toBe("BALANCE_DUE");
  });

  it("treats out-of-band terminal credit of remaining balance as Fully Paid", () => {
    const records = [
      { kind: "DEPOSIT" as const, status: "SUCCEEDED" as const, amountCents: 12000 },
      { kind: "BALANCE" as const, status: "SUCCEEDED" as const, amountCents: 28000 },
    ];
    expect(
      derivePaymentStatus({
        totalCents: 40000,
        depositCents: 12000,
        records,
        delivered: true,
      }),
    ).toBe("FULLY_PAID");
  });
});
