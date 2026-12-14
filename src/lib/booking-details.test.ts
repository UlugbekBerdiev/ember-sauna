import { describe, expect, it } from "vitest";
import { applyPhoneEdit, detailError, detailErrors, formatPhone, normalizeState } from "./booking-details";

const good = {
  firstName: "Sam",
  lastName: "Lee",
  email: "sam.lee@example.com",
  phone: "(443) 555-0123",
  address: "123 Main St",
  city: "Damascus",
  state: "MD",
  zip: "20872",
  notes: "Backyard, 8 ft gate, flat gravel drive",
};

describe("booking details", () => {
  it("accepts a complete request", () => {
    expect(detailErrors(good)).toEqual({});
  });

  it("rejects bad email, phone and address, and leaves access notes optional", () => {
    expect(Object.keys(detailErrors({
      ...good,
      email: "sam@example",
      phone: "1234567",
      address: "PO Box 12",
      notes: "  ",
    }))).toEqual(["email", "phone", "address"]);
  });

  it("only allows service-area states", () => {
    expect(normalizeState("maryland")).toBe("MD");
    expect(normalizeState("MA")).toBe("");
    expect(detailError("state", "Maryland")).not.toBe("");
  });

  it("formats phone digits as they are typed", () => {
    expect(formatPhone("443")).toBe("(443");
    expect(formatPhone("44355")).toBe("(443) 55");
    expect(formatPhone("4435550123")).toBe("(443) 555-0123");
    expect(formatPhone("+1 443.555.0123")).toBe("(443) 555-0123");
    expect(formatPhone("abc")).toBe("");
  });

  it("ignores an eleventh digit and keeps the cursor in place", () => {
    expect(applyPhoneEdit("(443) 555-0123", "(443) 9555-0123", 7)).toEqual({ value: "(443) 555-0123", caret: 4 });
    expect(applyPhoneEdit("(443) 55-0123", "(443) 955-0123", 7)).toEqual({ value: "(443) 955-0123", caret: 7 });
  });
});
