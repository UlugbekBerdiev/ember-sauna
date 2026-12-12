import { describe, expect, it } from "vitest";
import {
  AGREEMENT_CHECKBOX_LABEL,
  AGREEMENT_REQUIRED_MESSAGE,
  AGREEMENT_SECTIONS,
  AGREEMENT_VERSION,
  agreementPlainText,
  bookingReadyForUse,
  hasAcceptedAgreement,
  stampAgreementAcceptance,
} from "@/lib/customer-agreement";

describe("customer agreement v1.0", () => {
  it("includes every required section", () => {
    const titles = AGREEMENT_SECTIONS.map((section) => section.title.toLowerCase());
    expect(titles).toEqual(expect.arrayContaining([
      "customer and reservation information",
      "assumption of risk",
      "health and personal safety",
      "wood stove and fire safety",
      "general sauna rules",
      "children and guests",
      "trailer and property protection",
      "emergency procedures",
      "liability release and responsibility",
      "customer acknowledgment",
    ]));
    expect(AGREEMENT_VERSION).toBe("1.0");
    expect(AGREEMENT_CHECKBOX_LABEL).toMatch(/safety instructions/i);
    expect(AGREEMENT_REQUIRED_MESSAGE).toMatch(/customer agreement/i);
  });

  it("stamps an immutable acceptance record for the current version", () => {
    const stamped = stampAgreementAcceptance(new Date("2026-12-02T15:00:00.000Z"));
    expect(stamped.agreementAccepted).toBe(true);
    expect(stamped.agreementVersion).toBe("1.0");
    expect(stamped.agreementAcceptedAt).toBe("2026-12-02T15:00:00.000Z");
    expect(stamped.agreementTextSnapshot).toBe(agreementPlainText());
    expect(stamped.agreementTextSnapshot).toContain("Assumption of risk");
  });

  it("requires an explicit boolean acceptance flag", () => {
    expect(hasAcceptedAgreement({ agreementAccepted: true })).toBe(true);
    expect(hasAcceptedAgreement({ policyAccepted: true })).toBe(true);
    expect(hasAcceptedAgreement({ agreementAccepted: false })).toBe(false);
    expect(hasAcceptedAgreement({ agreementAccepted: "true" })).toBe(false);
  });

  it("treats a booking as ready only when paid and accepted", () => {
    expect(bookingReadyForUse({ paymentStatus: "PAID", agreementAccepted: true })).toBe(true);
    expect(bookingReadyForUse({ paymentStatus: "DEPOSIT_PAID", agreementAccepted: true })).toBe(true);
    expect(bookingReadyForUse({ paymentStatus: "FULLY_PAID", agreementAccepted: true })).toBe(true);
    expect(bookingReadyForUse({ paymentStatus: "PENDING", agreementAccepted: true })).toBe(false);
    expect(bookingReadyForUse({ paymentStatus: "PENDING_DEPOSIT", agreementAccepted: true })).toBe(false);
    expect(bookingReadyForUse({ paymentStatus: "PAID", agreementAccepted: false })).toBe(false);
  });
});
