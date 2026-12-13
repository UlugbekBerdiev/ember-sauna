import { describe, expect, it } from "vitest";
import {
  HOME_PACKAGE_NOTES,
  SPECIAL_ADD_ONS,
  SPECIAL_PACKAGE_EMAIL_SUBJECT,
  SPECIAL_PACKAGE_INSTRUCTIONS,
  SPECIAL_PACKAGE_REQUEST_CTAS,
  SPECIAL_PACKAGES,
  formatPackageRate,
  formatPackageRateFrom,
  formatPackageRateFromParts,
} from "./special-packages";

describe("special packages config", () => {
  it("keeps private session and self-pickup rates editable as cents", () => {
    const privateSessions = SPECIAL_PACKAGES.find((pkg) => pkg.id === "private-sessions");
    const selfPickup = SPECIAL_PACKAGES.find((pkg) => pkg.id === "self-pickup");

    expect(privateSessions?.rates.map((rate) => rate.amountCents)).toEqual([24900, 29900, 34900]);
    expect(selfPickup?.rates.map((rate) => rate.amountCents)).toEqual([17900, 24900, 39900, 79900]);
    expect(selfPickup?.prominentNote).toMatch(/Advance approval required/i);
    expect(selfPickup?.prominentNote).toMatch(/No automatic booking/i);
  });

  it("formats fixed and range add-on prices", () => {
    expect(formatPackageRate(SPECIAL_ADD_ONS[0])).toBe("$25.00");
    expect(formatPackageRate(SPECIAL_ADD_ONS[2])).toBe("$49.00");
    expect(formatPackageRate(SPECIAL_ADD_ONS[3])).toBe("$75–$100/hr (availability)");
  });

  it("prefixes From for compact marketing prices", () => {
    expect(formatPackageRateFromParts(SPECIAL_PACKAGES[0]!.rates[0]!)).toEqual({
      prefix: "From",
      amount: "$249.00",
    });
    expect(formatPackageRateFrom(SPECIAL_PACKAGES[0]!.rates[0]!)).toBe("From $249.00");
    expect(formatPackageRateFrom(SPECIAL_ADD_ONS[0]!)).toBe("From $25.00");
    expect(formatPackageRateFromParts(SPECIAL_ADD_ONS[3]!)).toEqual({
      prefix: "From",
      amount: "$75–$100/hr",
    });
    expect(formatPackageRateFrom(SPECIAL_ADD_ONS[3]!)).toBe("From $75–$100/hr");
    expect(HOME_PACKAGE_NOTES["private-sessions"]).toMatch(/request booking/i);
    expect(HOME_PACKAGE_NOTES["self-pickup"]).toMatch(/no automatic booking/i);
  });

  it("exposes request-only CTAs without booking checkout links", () => {
    expect(SPECIAL_PACKAGE_REQUEST_CTAS.call.href).toMatch(/^tel:/);
    expect(SPECIAL_PACKAGE_REQUEST_CTAS.text.href).toBe("sms:4435370266");
    expect(SPECIAL_PACKAGE_REQUEST_CTAS.email.href).toContain("/contact?");
    expect(SPECIAL_PACKAGE_REQUEST_CTAS.email.href).toContain(encodeURIComponent(SPECIAL_PACKAGE_EMAIL_SUBJECT));
    expect(SPECIAL_PACKAGE_REQUEST_CTAS.call.label).toBe("Call to Request Booking");
    expect(SPECIAL_PACKAGE_REQUEST_CTAS.text.label).toBe("Text to Request Booking");
    expect(SPECIAL_PACKAGE_REQUEST_CTAS.email.label).toBe("Email to Request Booking");
    expect(JSON.stringify(SPECIAL_PACKAGE_REQUEST_CTAS)).not.toMatch(/\/book/);
  });

  it("includes the approved instructions copy", () => {
    expect(SPECIAL_PACKAGE_INSTRUCTIONS).toContain("preferred date, rental duration, and delivery ZIP code");
    expect(SPECIAL_PACKAGE_INSTRUCTIONS).toContain("reservation is confirmed once payment is received");
  });
});
