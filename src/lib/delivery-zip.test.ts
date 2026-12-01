import { describe, expect, it } from "vitest";
import {
  ALLOWED_DELIVERY_ZIPS,
  checkDeliveryZip,
  DeliveryZipError,
  requireEligibleDeliveryZip,
} from "./delivery-zip";

const expectedAllowedZips = [
  "20001", "20002", "20003", "20004", "20005", "20006", "20007", "20008", "20009", "20010",
  "20011", "20012", "20015", "20016", "20017", "20018", "20019", "20020", "20024", "20032",
  "20036", "20037", "20812", "20814", "20815", "20816", "20817", "20818", "20832", "20833",
  "20837", "20841", "20850", "20851", "20852", "20853", "20854", "20855", "20857", "20859",
  "20871", "20872", "20874", "20876", "20877", "20878", "20879", "20880", "20882", "20886",
  "20895", "20901", "20902", "20903", "20904", "20906", "20910", "20912", "21029", "21036",
  "21701", "21702", "21703", "21704", "21710", "21737", "21754", "21765", "21770", "21771",
  "22040", "22041", "22042", "22043", "22044", "22046", "22066", "22101", "22102", "22180",
  "22181", "22182", "22201", "22202", "22203", "22204", "22205", "22206", "22207", "22209",
  "22213", "22301", "22302", "22303", "22304", "22305", "22311", "22312", "22314",
];

describe("delivery ZIP eligibility", () => {
  it("keeps the approved list exact and accepts every approved ZIP", () => {
    expect(ALLOWED_DELIVERY_ZIPS).toEqual(expectedAllowedZips);
    for (const zip of expectedAllowedZips) {
      expect(checkDeliveryZip(zip)).toEqual({ status: "eligible", zip });
    }
  });

  it("accepts newly added DC and Northern Virginia ZIPs", () => {
    expect(checkDeliveryZip("20001")).toEqual({ status: "eligible", zip: "20001" });
    expect(checkDeliveryZip("22201")).toEqual({ status: "eligible", zip: "22201" });
    expect(checkDeliveryZip("22314")).toEqual({ status: "eligible", zip: "22314" });
  });

  it("rejects a well-formed ZIP outside the standard delivery area", () => {
    expect(checkDeliveryZip("90210")).toMatchObject({ status: "outside", zip: "90210" });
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
    expect(requireEligibleDeliveryZip("20001")).toBe("20001");
  });

  it.each([
    ["a client-bypassed disallowed ZIP", "90210", "delivery-area"],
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