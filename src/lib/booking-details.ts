/** Contact and delivery checks shared by the details form and the checkout API. */

export const DELIVERY_STATES = [
  { code: "MD", name: "Maryland" },
  { code: "VA", name: "Virginia" },
  { code: "DC", name: "Washington, DC" },
  { code: "WV", name: "West Virginia" },
] as const;

export const ACCESS_NOTES_MIN = 10;
export const ACCESS_NOTES_MAX = 500;

export const DETAIL_FIELDS = [
  "firstName", "lastName", "email", "phone", "address", "city", "state", "zip", "notes",
] as const;

export type DetailField = (typeof DETAIL_FIELDS)[number];
export type ContactDetails = Record<DetailField, string>;

const EMAIL = /^[^\s@.]+(\.[^\s@.]+)*@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

/** Map "md" or "Maryland" to "MD"; anything outside the service area becomes "". */
export function normalizeState(value: string) {
  const wanted = value.trim().toLowerCase();
  const match = DELIVERY_STATES.find(
    ({ code, name }) => code.toLowerCase() === wanted || name.toLowerCase() === wanted,
  );
  return match?.code ?? "";
}

/** Ten US digits, or null when the value is not a usable phone number. */
export function phoneDigits(value: string) {
  const trimmed = value.trim();
  if (!/^\+?[\d\s().-]+$/.test(trimmed)) return null;
  let digits = trimmed.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(digits) ? digits : null;
}

export function formatPhone(value: string) {
  const digits = phoneDigits(value);
  if (!digits) return value;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

/** Message for one field, or "" when the value is acceptable. */
export function detailError(field: DetailField, raw: string) {
  const value = raw.trim();
  switch (field) {
    case "firstName":
      return value ? "" : "Enter your first name.";
    case "lastName":
      return value ? "" : "Enter your last name.";
    case "email":
      return EMAIL.test(value) ? "" : "Enter a valid email, like name@example.com.";
    case "phone":
      return phoneDigits(value) ? "" : "Enter a 10-digit mobile number, like (443) 555-0123.";
    case "address":
      if (/\bp\.?\s*o\.?\s*box\b/i.test(value)) return "Enter a street address. We cannot deliver to a PO Box.";
      return value.length >= 5 && /\d/.test(value) && /[A-Za-z]{2,}/.test(value)
        ? ""
        : "Enter the house number and street, like 123 Main St.";
    case "city":
      return /^[A-Za-z][A-Za-z .'-]+$/.test(value) ? "" : "Enter the city.";
    case "state":
      return DELIVERY_STATES.some(({ code }) => code === value.toUpperCase()) ? "" : "Choose MD, VA, DC or WV.";
    case "zip":
      return /^\d{5}(-\d{4})?$/.test(value) ? "" : "Enter a 5-digit ZIP code.";
    case "notes":
      return value.length >= ACCESS_NOTES_MIN ? "" : "Tell us where the trailer goes and how we get it there.";
  }
}

export function detailErrors(details: ContactDetails) {
  const errors: Partial<Record<DetailField, string>> = {};
  for (const field of DETAIL_FIELDS) {
    const message = detailError(field, String(details[field] ?? ""));
    if (message) errors[field] = message;
  }
  return errors;
}

export function firstDetailError(details: ContactDetails) {
  return Object.values(detailErrors(details))[0] ?? "";
}
