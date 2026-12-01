import { describe, expect, it } from "vitest";
import {
  ALLOWED_DELIVERY_ZIPS,
  checkDeliveryZip,
  DeliveryZipError,
  requireEligibleDeliveryZip,
} from "./delivery-zip";

const expectedAllowedZips = [
  "20874", "20876", "20877", "20878", "20879", "20882", "20886", "20871", "20872", "20841",
  "20837", "20850", "20851", "20852", "20853", "20854", "20855", "20857", "20859", "20832",
  "20833", "20880", "20901", "20902", "20903", "20904", "20906", "21701", "21702", "21703",
  "21704", "21754", "21771", "21710", "21770", "21029", "21036", "21737", "21765",
];

describe("delivery ZIP eligibility", () => {
  it("keeps the approved list exact and accepts every approved ZIP", () => {
    expect(ALLOWED_DELIVERY_ZIPS).toEqual(expectedAllowedZips);
    for (const zip of expectedAllowedZips) {
      expect(checkDeliveryZip(zip)).toEqual({ status: "eligible", zip });
    }
  });

  it("rejects a well-formed ZIP outside the standard delivery area", () => {
    expect(checkDeliveryZip("20001")).toMatchObject({ status: "outside", zip: "20001" });
  });

  it.each(["", "2087", "208741", "20874-1234", "20 874", "ABCDE"])(
    "rejects malformed input %j",
    (input) => {
      expect(checkDeliveryZip(input)).toMatchObject({ status: "malformed" });
    },
  );

  it("normalizes surrounding whitespace", () => {
    expect(checkDeliveryZip(" \n 20874 \t")).toEqual({ status: "eligible", zip: "20874" });
  });
});

describe("server-side delivery ZIP enforcement", () => {
  it("returns the normalized ZIP for an eligible checkout payload", () => {
    expect(requireEligibleDeliveryZip(" 20874 ")).toBe("20874");
  });

  it.each([
    ["a client-bypassed disallowed ZIP", "20001", "delivery-area"],
    ["a client-bypassed malformed ZIP", "20874-1234", "zip"],
  ])("rejects %s", (_label, zip, code) => {
    expect(() => requireEligibleDeliveryZip(zip)).toThrowError(DeliveryZipError);
    try {
      requireEligibleDeliveryZip(zip);
    } catch (error) {
      expect(error).toMatchObject({ code });
    }
  });
});
