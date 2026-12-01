export const ALLOWED_DELIVERY_ZIPS = [
  "20874", "20876", "20877", "20878", "20879", "20882", "20886", "20871", "20872", "20841",
  "20837", "20850", "20851", "20852", "20853", "20854", "20855", "20857", "20859", "20832",
  "20833", "20880", "20901", "20902", "20903", "20904", "20906", "21701", "21702", "21703",
  "21704", "21754", "21771", "21710", "21770", "21029", "21036", "21737", "21765",
] as const;

const allowedDeliveryZips = new Set<string>(ALLOWED_DELIVERY_ZIPS);

export const MALFORMED_ZIP_MESSAGE = "Enter a valid 5-digit ZIP code.";
export const OUTSIDE_DELIVERY_AREA_MESSAGE =
  "Outside our standard delivery area. Call us to request an exception.";

export type DeliveryZipResult =
  | { status: "eligible"; zip: string }
  | { status: "malformed" | "outside"; zip: string; message: string };

export function checkDeliveryZip(value: unknown): DeliveryZipResult {
  const zip = typeof value === "string" ? value.trim() : "";
  if (!/^\d{5}$/.test(zip)) {
    return { status: "malformed", zip, message: MALFORMED_ZIP_MESSAGE };
  }
  if (!allowedDeliveryZips.has(zip)) {
    return { status: "outside", zip, message: OUTSIDE_DELIVERY_AREA_MESSAGE };
  }
  return { status: "eligible", zip };
}

export class DeliveryZipError extends Error {
  constructor(
    readonly code: "zip" | "delivery-area",
    message: string,
  ) {
    super(message);
  }
}

export function requireEligibleDeliveryZip(value: unknown) {
  const result = checkDeliveryZip(value);
  if (result.status === "malformed") {
    throw new DeliveryZipError("zip", result.message);
  }
  if (result.status === "outside") {
    throw new DeliveryZipError("delivery-area", result.message);
  }
  return result.zip;
}
