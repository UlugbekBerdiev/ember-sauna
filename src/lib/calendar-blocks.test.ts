import { describe, expect, it } from "vitest";
import {
  calendarBlockToStay,
  isValidBlockDateKey,
  normalizeBlockRange,
} from "./calendar-block-range";
import { isDateOccupied, isBookingDateSelectable } from "./booking-time";

describe("calendar blocks", () => {
  it("accepts valid inclusive date ranges", () => {
    expect(isValidBlockDateKey("2026-12-10")).toBe(true);
    expect(isValidBlockDateKey("2026-13-01")).toBe(false);
    expect(normalizeBlockRange("2026-12-10", "")).toEqual({
      startDate: "2026-12-10",
      endDate: "2026-12-10",
    });
    expect(normalizeBlockRange("2026-12-10", "2026-12-12")).toEqual({
      startDate: "2026-12-10",
      endDate: "2026-12-12",
    });
    expect(() => normalizeBlockRange("2026-12-12", "2026-12-10")).toThrow(/valid start date/i);
  });

  it("maps blocked days to occupied stay windows like held bookings", () => {
    const stay = calendarBlockToStay("2026-12-10", "2026-12-11");
    const now = new Date("2026-12-01T15:00:00Z");
    expect(isDateOccupied("2026-12-09", [stay])).toBe(false);
    expect(isDateOccupied("2026-12-10", [stay])).toBe(true);
    expect(isDateOccupied("2026-12-11", [stay])).toBe(true);
    expect(isDateOccupied("2026-12-12", [stay])).toBe(false);
    expect(isBookingDateSelectable("2026-12-10", now, [stay])).toBe(false);
    expect(isBookingDateSelectable("2026-12-11", now, [stay])).toBe(false);
    expect(isBookingDateSelectable("2026-12-12", now, [stay])).toBe(true);
  });
});
