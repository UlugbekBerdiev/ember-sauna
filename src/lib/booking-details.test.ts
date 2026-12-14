import { describe, expect, it } from "vitest";
import { detailError, detailErrors, formatPhone, normalizeState } from "./booking-details";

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

  it("rejects bad email, phone, address and empty access notes", () => {
    expect(Object.keys(detailErrors({
      ...good,
      email: "sam@example",
      phone: "1234567",
      address: "PO Box 12",
      notes: "  ",
    }))).toEqual(["email", "phone", "address", "notes"]);
  });

  it("only allows service-area states", () => {
    expect(normalizeState("maryland")).toBe("MD");
    expect(normalizeState("MA")).toBe("");
    expect(detailError("state", "Maryland")).not.toBe("");
  });

  it("formats US phone numbers", () => {
    expect(formatPhone("+1 443.555.0123")).toBe("(443) 555-0123");
  });
});
