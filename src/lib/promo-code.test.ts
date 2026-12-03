import { describe, expect, it } from "vitest";
import {
  applyPercentDiscount,
  checkPromoAvailability,
  generatePromoCode,
  normalizePromoCode,
  promoExpiresInOneMonth,
} from "./promo-code";

describe("promo codes", () => {
  it("normalizes a guest-entered code", () => {
    expect(normalizePromoCode("  ember-ab12  ")).toBe("EMBER-AB12");
    expect(normalizePromoCode("  ember20  ")).toBe("EMBER20");
    expect(normalizePromoCode("no")).toBe("");
    expect(normalizePromoCode("ok code!")).toBe("OK-CODE");
  });

  it("covers the full amount at 100 percent", () => {
    expect(applyPercentDiscount(91000, 100)).toEqual({ discountCents: 91000, totalCents: 0 });
  });

  it("rounds a partial percent off the amount due", () => {
    expect(applyPercentDiscount(91000, 25)).toEqual({ discountCents: 22750, totalCents: 68250 });
    expect(applyPercentDiscount(35000, 20)).toEqual({ discountCents: 7000, totalCents: 28000 });
  });

  it("rejects a percent outside 1 to 100", () => {
    expect(() => applyPercentDiscount(1000, 0)).toThrow(/1 to 100/);
    expect(() => applyPercentDiscount(1000, 101)).toThrow(/1 to 100/);
  });

  it("generates a one-time style code", () => {
    expect(generatePromoCode()).toMatch(/^EMBER-[A-Z2-9]{6}$/);
  });

  it("keeps reusable codes available until expiry or retirement", () => {
    const now = new Date("2026-12-02T19:00:00-05:00");
    expect(
      checkPromoAvailability(
        { redeemedAt: null, reusable: true, expiresAt: new Date("2027-01-02T19:00:00-05:00") },
        now,
      ),
    ).toBeNull();
    expect(
      checkPromoAvailability(
        { redeemedAt: null, reusable: true, expiresAt: new Date("2026-12-01T19:00:00-05:00") },
        now,
      ),
    ).toEqual({ code: "expired", message: "That code has expired." });
    expect(
      checkPromoAvailability(
        { redeemedAt: now, reusable: true, expiresAt: new Date("2027-01-02T19:00:00-05:00") },
        now,
      ),
    ).toEqual({ code: "used", message: "That code is no longer available." });
    expect(
      checkPromoAvailability(
        { redeemedAt: now, reusable: false, expiresAt: null },
        now,
      ),
    ).toEqual({ code: "used", message: "That code has already been used." });
  });

  it("computes a one-month expiry from activation", () => {
    expect(promoExpiresInOneMonth(new Date("2026-12-02T19:12:00-05:00")).toISOString()).toBe(
      new Date("2027-01-02T19:12:00-05:00").toISOString(),
    );
  });
});
