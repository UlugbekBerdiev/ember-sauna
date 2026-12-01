export const ALLOWED_DELIVERY_ZIPS = [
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