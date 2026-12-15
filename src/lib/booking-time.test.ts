import { describe, expect, it } from "vitest";
import {
  calculateBookingSchedule,
  dayStatus,
  daysBetween,
  defaultStaySchedule,
  formatClock,
  rentalDateKeys,
  startTimesFor,
  START_TIME_OPTIONS,
  wallInstant,
} from "./booking-time";

const stay = (checkIn: string, checkOut: string) => ({
  checkInAt: new Date(checkIn),
  checkOutAt: new Date(checkOut),
});

// January 2027, New York is UTC-5.
const jan12to14 = stay("2027-01-12T13:00:00Z", "2027-01-14T12:00:00Z"); // 8 AM to 7 AM
const now = new Date("2026-12-15T17:38:00Z");

describe("rental hours", () => {
  it("offers whole-hour starts from 8 AM to 8 PM", () => {
    expect(START_TIME_OPTIONS).toHaveLength(13);
    expect(START_TIME_OPTIONS[0]).toBe("08:00");
    expect(START_TIME_OPTIONS.at(-1)).toBe("20:00");
  });

  it("makes every day exactly 24 hours, check-out at the same hour", () => {
    expect(calculateBookingSchedule(["2027-01-10"], "17:00", "", now)).toEqual({
      checkInAt: "2027-01-10T17:00:00",
      checkOutAt: "2027-01-11T17:00:00",
    });
    expect(calculateBookingSchedule(["2027-01-10", "2027-01-11", "2027-01-12"], "09:00", "", now)).toEqual({
      checkInAt: "2027-01-10T09:00:00",
      checkOutAt: "2027-01-13T09:00:00",
    });
    expect(defaultStaySchedule(["2026-12-31"], "08:00")).toEqual({
      checkInAt: "2026-12-31T08:00:00",
      checkOutAt: "2027-01-01T08:00:00",
    });
  });

  it("rejects bad input", () => {
    expect(calculateBookingSchedule([], "17:00", "", now)).toBeNull();
    expect(calculateBookingSchedule(["2027-01-10"], "", "", now)).toBeNull();
    expect(calculateBookingSchedule(["2027-01-10"], "21:00", "", now)).toBeNull();
    expect(calculateBookingSchedule(["2027-01-10"], "07:00", "", now)).toBeNull();
    expect(calculateBookingSchedule(["2027-01-10", "2027-01-12"], "17:00", "", now)).toBeNull();
    expect(calculateBookingSchedule(["2027-02-30"], "17:00", "", now)).toBeNull();
    expect(calculateBookingSchedule(rentalDateKeys("2027-01-01", 15), "17:00", "", now)).toBeNull();
  });

  it("converts New York wall time with daylight saving", () => {
    expect(wallInstant("2027-01-10T17:00:00").toISOString()).toBe("2027-01-10T22:00:00.000Z");
    expect(wallInstant("2027-07-10T17:00:00").toISOString()).toBe("2027-07-10T21:00:00.000Z");
    expect(daysBetween("2027-01-10", "2027-01-12")).toBe(2);
  });
});

describe("availability around another booking", () => {
  it("never lets a check-out plus 1 service hour reach the next booking", () => {
    // Next booking starts Jan 12 at 8 AM.
    expect(startTimesFor("2027-01-10", 1, now, [jan12to14])).toHaveLength(13);
    expect(startTimesFor("2027-01-10", 2, now, [jan12to14])).toEqual([]);
    expect(startTimesFor("2027-01-11", 1, now, [jan12to14])).toEqual([]);
    expect(calculateBookingSchedule(["2027-01-11"], "17:00", "", now, [jan12to14])).toBeNull();
  });

  it("allows a start one service hour after the previous check-out", () => {
    // Check-out Jan 14 at 7 AM, so the next stay may start at 8 AM.
    expect(startTimesFor("2027-01-14", 1, now, [jan12to14])[0]).toBe("08:00");
    const outAt4pm = stay("2027-02-01T13:00:00Z", "2027-02-03T21:00:00Z");
    expect(startTimesFor("2027-02-03", 1, now, [outAt4pm])[0]).toBe("17:00");
    expect(calculateBookingSchedule(["2027-02-03"], "16:00", "", now, [outAt4pm])).toBeNull();
    expect(calculateBookingSchedule(["2027-02-03"], "17:00", "", now, [outAt4pm])).not.toBeNull();
  });

  it("allows a check-out one service hour before the next booking", () => {
    const startsAt5pm = stay("2027-02-05T22:00:00Z", "2027-02-06T22:00:00Z"); // Feb 5, 5 PM
    // A stay ending Feb 5 at 3 PM leaves the 4 PM service hour.
    expect(calculateBookingSchedule(["2027-02-04"], "15:00", "", now, [startsAt5pm])).not.toBeNull();
    expect(calculateBookingSchedule(["2027-02-04"], "16:00", "", now, [startsAt5pm])).not.toBeNull();
    expect(calculateBookingSchedule(["2027-02-04"], "17:00", "", now, [startsAt5pm])).toBeNull();
  });
});

describe("same-day booking", () => {
  it("offers later hours today and none after the last start hour", () => {
    const lunchtime = new Date("2026-12-15T17:48:00Z"); // 12:48 PM New York
    expect(startTimesFor("2026-12-15", 1, lunchtime, []).map(formatClock)[0]).toBe("1:00 PM");
    const lateEvening = new Date("2026-12-16T02:30:00Z"); // 9:30 PM New York
    expect(startTimesFor("2026-12-15", 1, lateEvening, [])).toEqual([]);
    expect(dayStatus("2026-12-15", lateEvening, []).kind).toBe("past");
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
    const beforeBooking = dayStatus("2027-01-11", now, stays);
    expect(beforeBooking).toMatchObject({ kind: "partial", canStart: false, canEnd: true });
    expect(dayStatus("2027-01-14", now, stays)).toMatchObject({ kind: "partial", canStart: true, startFrom: "08:00" });
  });

  it("shows a 4 PM check-out day as free from 5 PM", () => {
    const outAt4pm = [stay("2027-02-01T13:00:00Z", "2027-02-03T21:00:00Z")];
    expect(dayStatus("2027-02-02", now, outAt4pm).kind).toBe("booked");
    expect(dayStatus("2027-02-03", now, outAt4pm)).toMatchObject({ kind: "partial", startFrom: "17:00", freeLater: true });
    expect(dayStatus("2027-02-04", now, outAt4pm).kind).toBe("free");
  });
});
