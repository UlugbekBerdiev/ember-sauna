import { describe, expect, it } from "vitest";
import { defaultStaySchedule } from "./booking-time";
import {
  billableDateKeys,
  calculateRentalPrice,
  formatCurrency,
  formatMultiDayDiscountSummary,
  fromDateKey,
  getDailyRate,
  getDailyRateRows,
  getDiscountRate,
  rentalDayCount,
  stayLengthNote,
  toDateKey,
} from "./pricing";
import { finalizeCheckoutMoney } from "./checkout-money";

function quoteStay(selected: string[], checkInAt: string, checkOutAt: string) {
  const dates = billableDateKeys(selected, checkInAt, checkOutAt);
  return { dates, quote: calculateRentalPrice(dates.map(fromDateKey)) };
}

describe("formatCurrency", () => {
  it("keeps cents on promo deposit summary amounts", () => {
    const money = finalizeCheckoutMoney({
      pricedTotalCents: 45000,
      percentOff: 99,
      depositPercent: 30,
    });
    expect(formatCurrency(money.promoDiscountCents)).toBe("$445.50");
    expect(formatCurrency(money.totalCents)).toBe("$4.50");
    expect(formatCurrency(money.depositCents)).toBe("$1.35");
    expect(formatCurrency(money.remainingCents)).toBe("$3.15");
    expect(formatCurrency(45000)).toBe("$450.00");
  });
});

describe("daily pricing", () => {
  it("uses weekday, Friday, and weekend rates", () => {
    expect(getDailyRate(new Date(2024, 10, 14))).toBe(35000);
    expect(getDailyRate(new Date(2024, 10, 15))).toBe(40000);
    expect(getDailyRate(new Date(2024, 10, 16))).toBe(45000);
    expect(getDailyRate(new Date(2024, 10, 17))).toBe(45000);
  });

  it("applies the approved placeholder multi-day schedule", () => {
    expect(getDiscountRate(1)).toBe(0);
    expect(getDiscountRate(2)).toBe(0.2);
    expect(getDiscountRate(3)).toBe(0.3);
    expect(getDiscountRate(4)).toBe(0.4);
    expect(getDiscountRate(9)).toBe(0.4);
  });

  it("exposes shared daily rows and multi-day summary for marketing surfaces", () => {
    expect(getDailyRateRows()).toEqual([
      { label: "Monday—Thursday", amountCents: 35000 },
      { label: "Friday", amountCents: 40000 },
      { label: "Saturday—Sunday", amountCents: 45000 },
    ]);
    expect(formatMultiDayDiscountSummary()).toBe("2 days 20% off · 3 days 30% off · 4+ days 40% off");
  });

  it("matches the canonical Friday-through-Sunday example", () => {
    const quote = calculateRentalPrice([
      new Date(2024, 10, 15),
      new Date(2024, 10, 16),
      new Date(2024, 10, 17),
    ]);
    expect(quote.subtotal).toBe(130000);
    expect(quote.discount).toBe(39000);
    expect(quote.total).toBe(91000);
  });

  it("deduplicates dates before pricing", () => {
    const date = new Date(2024, 10, 15);
    expect(calculateRentalPrice([date, new Date(date)]).lineItems).toHaveLength(1);
  });

  it("uses local calendar fields for stable date keys", () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("counts a stay that runs past 24 hours as another rental day", () => {
    expect(rentalDayCount("2026-11-27T08:00:00", "2026-11-28T07:00:00")).toBe(1);
    expect(rentalDayCount("2026-11-27T08:00:00", "2026-11-28T08:00:00")).toBe(1);
    expect(rentalDayCount("2026-11-27T08:00:00", "2026-11-28T09:00:00")).toBe(2);
    expect(rentalDayCount("2026-11-27T08:00:00", "2026-11-29T08:00:00")).toBe(2);
    expect(rentalDayCount("2026-11-27T08:00:00", "2026-11-29T08:00:01")).toBe(3);
  });

  it("prices the Friday morning to Saturday evening stay as two days", () => {
    const { dates, quote } = quoteStay(
      ["2026-11-27"],
      "2026-11-27T08:00:00",
      "2026-11-28T18:00:00",
    );
    expect(dates).toEqual(["2026-11-27", "2026-11-28"]);
    expect(quote.subtotal).toBe(85000);
    expect(quote.discountRate).toBe(0.2);
    expect(quote.total).toBe(68000);
  });

  it("prices one highlighted calendar day as one rental day", () => {
    const preview = defaultStaySchedule(["2026-12-04"]);
    expect(preview).toEqual({
      checkInAt: "2026-12-04T17:00:00",
      checkOutAt: "2026-12-05T15:00:00",
    });
    const { dates, quote } = quoteStay(["2026-12-04"], preview!.checkInAt, preview!.checkOutAt);
    expect(dates).toEqual(["2026-12-04"]);
    expect(quote.lineItems).toHaveLength(1);
    expect(quote.subtotal).toBe(40000);
    expect(quote.discountRate).toBe(0);
    expect(quote.total).toBe(40000);
  });

  it("prices two highlighted days within 24 hours as the check-in day only", () => {
    const selected = ["2026-12-04", "2026-12-05"];
    const preview = defaultStaySchedule(selected);
    expect(preview).toEqual({
      checkInAt: "2026-12-04T17:00:00",
      checkOutAt: "2026-12-05T16:00:00",
    });
    const unsetTimes = quoteStay(selected, preview!.checkInAt, preview!.checkOutAt);
    expect(unsetTimes.dates).toEqual(["2026-12-04"]);
    expect(unsetTimes.quote.subtotal).toBe(40000);
    expect(unsetTimes.quote.discountRate).toBe(0);
    expect(unsetTimes.quote.total).toBe(40000);
    expect(stayLengthNote(2, 1)).toMatch(/1-day rental/);

    const chosenTimes = quoteStay(selected, "2026-12-04T17:00:00", "2026-12-05T11:00:00");
    expect(chosenTimes.dates).toEqual(["2026-12-04"]);
    expect(chosenTimes.quote.total).toBe(40000);
  });

  it("prices two highlighted days past 24 hours as two rental days", () => {
    const { dates, quote } = quoteStay(
      ["2026-12-04", "2026-12-05"],
      "2026-12-04T08:00:00",
      "2026-12-05T18:00:00",
    );
    expect(dates).toEqual(["2026-12-04", "2026-12-05"]);
    expect(quote.subtotal).toBe(85000);
    expect(quote.discountRate).toBe(0.2);
    expect(quote.total).toBe(68000);
  });

  it("prices three highlighted days with a +23h checkout as two rental days", () => {
    const selected = ["2026-11-20", "2026-11-21", "2026-11-22"];
    const preview = defaultStaySchedule(selected, "17:00");
    expect(preview).toEqual({
      checkInAt: "2026-11-20T17:00:00",
      checkOutAt: "2026-11-22T16:00:00",
    });
    const { dates, quote } = quoteStay(selected, preview!.checkInAt, preview!.checkOutAt);
    expect(dates).toEqual(["2026-11-20", "2026-11-21"]);
    expect(quote.subtotal).toBe(85000);
    expect(quote.discountRate).toBe(0.2);
    expect(quote.total).toBe(68000);
  });
});
