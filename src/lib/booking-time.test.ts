import { describe, expect, it } from "vitest";
import {
  calculateBookingSchedule,
  checkOutTimeFor,
  dayStatus,
  daysBetween,
  defaultStaySchedule,
  formatClock,
  rentalDateKeys,
  startTimesFor,
  START_TIME_OPTIONS,
  stayHours,
  wallInstant,
} from "./booking-time";

const stay = (checkIn: string, checkOut: string) => ({
  checkInAt: new Date(checkIn),
  checkOutAt: new Date(checkOut),
});

// January 2027, New York is UTC-5.
const jan12to14 = stay("2027-01-12T13:00:00Z", "2027-01-14T12:00:00Z"); // 8 AM to 7 AM
const now = new Date("2026-12-15T17:38:00Z");

describe("hotel-style rental hours", () => {
  it("offers check-in from 10 AM to 6 PM", () => {
    expect(START_TIME_OPTIONS).toHaveLength(9);
    expect(START_TIME_OPTIONS[0]).toBe("10:00");
    expect(START_TIME_OPTIONS.at(-1)).toBe("18:00");
  });

  it("checks out 4 hours earlier the next day, never before 8 AM", () => {
    expect(checkOutTimeFor("10:00")).toBe("08:00");
    expect(checkOutTimeFor("11:00")).toBe("08:00");
    expect(checkOutTimeFor("12:00")).toBe("08:00");
    expect(checkOutTimeFor("13:00")).toBe("09:00");
    expect(checkOutTimeFor("16:00")).toBe("12:00");
    expect(checkOutTimeFor("18:00")).toBe("14:00");
    expect(calculateBookingSchedule(["2027-01-10"], "16:00", "", now)).toEqual({
      checkInAt: "2027-01-10T16:00:00",
      checkOutAt: "2027-01-11T12:00:00",
    });
    const tenAm = calculateBookingSchedule(["2027-01-10"], "10:00", "", now)!;
    expect(tenAm.checkOutAt).toBe("2027-01-11T08:00:00");
    expect(stayHours(tenAm.checkInAt, tenAm.checkOutAt)).toBe(22);
    const fourPm = calculateBookingSchedule(["2027-01-10"], "16:00", "", now)!;
    expect(stayHours(fourPm.checkInAt, fourPm.checkOutAt)).toBe(20);
  });

  it("adds 24 hours for every extra day", () => {
    const three = calculateBookingSchedule(["2027-01-10", "2027-01-11", "2027-01-12"], "16:00", "", now)!;
    expect(three).toEqual({ checkInAt: "2027-01-10T16:00:00", checkOutAt: "2027-01-13T12:00:00" });
    expect(stayHours(three.checkInAt, three.checkOutAt)).toBe(68);
    expect(defaultStaySchedule(["2026-12-31"], "10:00")).toEqual({
      checkInAt: "2026-12-31T10:00:00",
      checkOutAt: "2027-01-01T08:00:00",
    });
    expect(defaultStaySchedule(["2026-12-31"])?.checkInAt).toBe("2026-12-31T16:00:00");
  });

  it("rejects bad input", () => {
    expect(calculateBookingSchedule([], "16:00", "", now)).toBeNull();
    expect(calculateBookingSchedule(["2027-01-10"], "", "", now)).toBeNull();
    expect(calculateBookingSchedule(["2027-01-10"], "19:00", "", now)).toBeNull();
    expect(calculateBookingSchedule(["2027-01-10"], "09:00", "", now)).toBeNull();
    expect(calculateBookingSchedule(["2027-01-10", "2027-01-12"], "16:00", "", now)).toBeNull();
    expect(calculateBookingSchedule(["2027-02-30"], "16:00", "", now)).toBeNull();
    expect(calculateBookingSchedule(rentalDateKeys("2027-01-01", 15), "16:00", "", now)).toBeNull();
  });

  it("converts New York wall time with daylight saving", () => {
    expect(wallInstant("2027-01-10T17:00:00").toISOString()).toBe("2027-01-10T22:00:00.000Z");
    expect(wallInstant("2027-07-10T17:00:00").toISOString()).toBe("2027-07-10T21:00:00.000Z");
    expect(daysBetween("2027-01-10", "2027-01-12")).toBe(2);
  });
});

describe("availability around another booking", () => {
  it("never lets a check-out plus 4 cleaning hours reach the next booking", () => {
    // Next booking starts Jan 12 at 8 AM.
    expect(startTimesFor("2027-01-10", 1, now, [jan12to14])).toHaveLength(9);
    expect(startTimesFor("2027-01-10", 2, now, [jan12to14])).toEqual([]);
    expect(startTimesFor("2027-01-11", 1, now, [jan12to14])).toEqual([]);
    expect(calculateBookingSchedule(["2027-01-11"], "16:00", "", now, [jan12to14])).toBeNull();
  });

  it("allows check-in 4 hours after the previous check-out", () => {
    const outAtNoon = stay("2027-02-01T13:00:00Z", "2027-02-03T17:00:00Z"); // out Feb 3, 12 PM
    expect(startTimesFor("2027-02-03", 1, now, [outAtNoon]).map(formatClock)).toEqual(["4:00 PM", "5:00 PM", "6:00 PM"]);
    expect(calculateBookingSchedule(["2027-02-03"], "15:00", "", now, [outAtNoon])).toBeNull();
    expect(calculateBookingSchedule(["2027-02-03"], "16:00", "", now, [outAtNoon])).not.toBeNull();
  });

  it("allows a check-out 4 hours before the next booking", () => {
    const startsAt5pm = stay("2027-02-05T22:00:00Z", "2027-02-06T22:00:00Z"); // Feb 5, 5 PM
    // Check-in 5 PM Feb 4 checks out 1 PM Feb 5, which leaves exactly 4 hours.
    expect(calculateBookingSchedule(["2027-02-04"], "17:00", "", now, [startsAt5pm])).not.toBeNull();
    expect(calculateBookingSchedule(["2027-02-04"], "18:00", "", now, [startsAt5pm])).toBeNull();
  });
});

describe("same-day booking", () => {
  it("offers later hours today and none after the last check-in hour", () => {
    const lunchtime = new Date("2026-12-15T17:48:00Z"); // 12:48 PM New York
    expect(startTimesFor("2026-12-15", 1, lunchtime, []).map(formatClock)[0]).toBe("1:00 PM");
    const evening = new Date("2026-12-15T23:30:00Z"); // 6:30 PM New York
    expect(startTimesFor("2026-12-15", 1, evening, [])).toEqual([]);
    expect(dayStatus("2026-12-15", evening, []).kind).toBe("past");
  });
});

describe("calendar colours", () => {
  const stays = [stay("2027-01-01T13:00:00Z", "2027-01-02T12:00:00Z"), jan12to14];

  it("marks booked, partly booked and free days", () => {
    expect(dayStatus("2026-12-14", now, stays).kind).toBe("past");
    expect(dayStatus("2027-01-01", now, stays).kind).toBe("booked");
    expect(dayStatus("2027-01-12", now, stays).kind).toBe("booked");
    expect(dayStatus("2027-01-13", now, stays).kind).toBe("booked");
    expect(dayStatus("2027-01-10", now, stays).kind).toBe("free");
    expect(dayStatus("2027-01-11", now, stays)).toMatchObject({ kind: "partial", canStart: false, canEnd: true });
    expect(dayStatus("2027-01-14", now, stays)).toMatchObject({ kind: "partial", canStart: true, startFrom: "11:00" });
  });

  it("shows a noon check-out day as free from 4 PM", () => {
    const outAtNoon = [stay("2027-02-01T13:00:00Z", "2027-02-03T17:00:00Z")];
    expect(dayStatus("2027-02-02", now, outAtNoon).kind).toBe("booked");
    expect(dayStatus("2027-02-03", now, outAtNoon)).toMatchObject({ kind: "partial", startFrom: "16:00", freeLater: true });
    expect(dayStatus("2027-02-04", now, outAtNoon).kind).toBe("free");
  });
});
