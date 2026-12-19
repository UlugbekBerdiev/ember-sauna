import { describe, expect, it } from "vitest";
import { finalizeCheckoutMoney, resolveDraftPromoCode } from "./checkout-money";

describe("resolveDraftPromoCode", () => {
  it("prefers the draft promoCode column, then payload code", () => {
    expect(
      resolveDraftPromoCode({ promoCode: "EMBER-TEST", payloadCode: "OTHER" }),
    ).toBe("EMBER-TEST");
    expect(resolveDraftPromoCode({ promoCode: null, payloadCode: "ember-test" })).toBe(
      "EMBER-TEST",
    );
    expect(resolveDraftPromoCode({ promoCode: "", payloadCode: "" })).toBeNull();
  });
});

describe("finalizeCheckoutMoney", () => {
  it("applies a 99% promo to weekend pricing before deposit math", () => {
    // $450 weekend → $4.50 after 99% off → $1.35 deposit → $3.15 remaining
    const money = finalizeCheckoutMoney({
      pricedTotalCents: 45000,
      percentOff: 99,
      depositPercent: 30,
    });
    expect(money).toEqual({
      totalCents: 450,
      promoDiscountCents: 44550,
      depositCents: 135,
      remainingCents: 315,
    });
  });

  it("keeps full-price deposit math when no promo is present", () => {
    const money = finalizeCheckoutMoney({
      pricedTotalCents: 45000,
      percentOff: null,
      depositPercent: 30,
    });
    expect(money).toEqual({
      totalCents: 45000,
      promoDiscountCents: 0,
      depositCents: 13500,
      remainingCents: 31500,
    });
  });
});
