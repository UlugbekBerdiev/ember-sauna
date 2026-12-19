import { describe, expect, it } from "vitest";
import {
  calendarBlockToStay,
  isValidBlockDateKey,
  normalizeBlockRange,
} from "./calendar-block-range";
import { calculateBookingSchedule, dayStatus } from "./booking-time";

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

  it("holds the sauna from midnight on the first day to midnight after the last", () => {
    const stay = calendarBlockToStay("2026-12-10", "2026-12-11");
    const now = new Date("2026-12-01T15:00:00Z");
    expect(dayStatus("2026-12-09", now, [stay]).canStart).toBe(false); // a full 24 hours would run into the block
    expect(dayStatus("2026-12-09", now, [stay]).canEnd).toBe(true);
    expect(dayStatus("2026-12-10", now, [stay]).kind).toBe("booked");
    expect(dayStatus("2026-12-11", now, [stay]).kind).toBe("booked");
    expect(dayStatus("2026-12-12", now, [stay])).toMatchObject({ kind: "free", canStart: true });
    expect(calculateBookingSchedule(["2026-12-10"], "16:00", "", now, [stay])).toBeNull();
    expect(calculateBookingSchedule(["2026-12-12"], "10:00", "", now, [stay])).not.toBeNull();
  });
});
