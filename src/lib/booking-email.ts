import { Resend } from "resend";
import { AGREEMENT_FULL_TITLE } from "@/lib/customer-agreement";
import { COMPANY_ADDRESS, PUBLIC_PHONE } from "@/lib/site-contact";
import { formatCurrency } from "@/lib/pricing";
import { classifyResendFailure, formatResendFailureLog } from "@/lib/resend-failure";

const AGREEMENT_EMAIL_NOTE =
  "Thank you for your reservation. You accepted our Customer Agreement, Safety Rules & Liability Waiver during checkout. Please review the safety instructions before using the sauna.";
const AGREEMENT_URL = "https://www.mobilesaunarent.com/agreement";

export type BookingEmailKind =
  | "owner_new_booking"
  | "customer_acknowledgment"
  | "customer_confirmation"
  | "customer_rejection"
  | "customer_cancellation"
  | "owner_cancellation";

export type BookingEmailPayload = {
  reference: string;
  customerName: string;
  customerEmail: string;
  phone: string;
  checkInAt: string;
  checkOutAt: string;
  address: string;
  totalCents: number;
  paymentStatus: string;
  statusLabel: string;
};

type EmailEnv = Record<string, string | undefined>;

export type EmailSendResult = {
  kind: BookingEmailKind;
  sent: boolean;
  skipped?: "unconfigured" | "missing_recipient";
  error?: string;
  reason?: string;
  fromDomain?: string | null;
};

export type ResendMailer = {
  emails: {
    send: (
      payload: {
        from: string;
        to: string | string[];
        subject: string;
        html: string;
        text: string;
        replyTo?: string | string[];
        headers?: Record<string, string>;
      },
      options?: { idempotencyKey?: string },
    ) => Promise<{
      data: { id: string } | null;
      error: { message: string; name?: string; statusCode?: number | null } | null;
    }>;
  };
};

const BRAND = {
  charcoal: "#141512",
  panel: "#1c1d19",
  gold: "#c4a16d",
  muted: "#b5b1a7",
  rule: "#86663d",
  cream: "#f3eee4",
} as const;

export function bookingEmailSubjects(payload: BookingEmailPayload): Record<BookingEmailKind, string> {
  return {
    owner_new_booking: `New booking request ${payload.reference}`,
    customer_acknowledgment: `We received your Ember booking request ${payload.reference}`,
    customer_confirmation: `Your Ember booking ${payload.reference} is confirmed`,
    customer_rejection: `Update on Ember booking request ${payload.reference}`,
    customer_cancellation: `Ember booking ${payload.reference} was canceled`,
    owner_cancellation: `Booking canceled ${payload.reference}`,
  };
}

export function formatEmailWallTime(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) {
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(value));
    } catch {
      return value;
    }
  }
  const [, year, month, day, hourText, minute] = match;
  const hour = Number(hourText);
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  const weekday = date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
  const monthName = date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  return `${weekday}, ${monthName} ${Number(day)}, ${year}, ${hour12}:${minute} ${suffix}`;
}

export function bookingEmailText(kind: BookingEmailKind, payload: BookingEmailPayload) {
  const checkIn = formatEmailWallTime(payload.checkInAt);
  const checkOut = formatEmailWallTime(payload.checkOutAt);
  const amount = formatCurrency(payload.totalCents);
  const essentials = [
    `Reference: ${payload.reference}`,
    `Guest: ${payload.customerName}`,
    `Phone: ${payload.phone}`,
    `Email: ${payload.customerEmail}`,
    `Check-in: ${checkIn}`,
    `Check-out: ${checkOut}`,
    `Delivery: ${payload.address}`,
    `Amount: ${amount}`,
    `Payment: ${payload.paymentStatus}`,
    `Status: ${payload.statusLabel}`,
  ];

  switch (kind) {
    case "owner_new_booking":
      return [
        isConfirmedStatus(payload.statusLabel)
          ? "New Ember Sauna booking (confirmed)."
          : "New Ember Sauna booking request.",
        ...essentials,
        "",
        isConfirmedStatus(payload.statusLabel)
          ? "No admin approval is required — the booking is already confirmed."
          : "Review and approve or reject in admin.",
      ].join("\n");
    case "customer_acknowledgment":
      return [
        `Hi ${payload.customerName},`,
        "",
        "Thanks for booking Ember Sauna Co. We received your request and it is pending review.",
        "",
        AGREEMENT_EMAIL_NOTE,
        `Review the ${AGREEMENT_FULL_TITLE}: ${AGREEMENT_URL}`,
        "",
        ...essentials,
        "",
        `Questions? Call ${PUBLIC_PHONE.display}.`,
        "",
        "— Ember Sauna Co.",
      ].join("\n");
    case "customer_confirmation":
      return [
        `Hi ${payload.customerName},`,
        "",
        payload.totalCents === 0
          ? "Your Ember booking is confirmed. Your promo covered the rental — no card charge."
          : "Your Ember booking is confirmed. Payment was received and your rental is on the schedule.",
        "",
        AGREEMENT_EMAIL_NOTE,
        `Review the ${AGREEMENT_FULL_TITLE}: ${AGREEMENT_URL}`,
        "",
        ...essentials,
        "",
        `We will deliver to your site as scheduled. Call ${PUBLIC_PHONE.display} with any changes.`,
        "",
        "— Ember Sauna Co.",
      ].join("\n");
    case "customer_rejection":
      return [
        `Hi ${payload.customerName},`,
        "",
        "We reviewed your Ember booking request and are unable to accept it as submitted.",
        "",
        ...essentials,
        "",
        `If you already paid, we will follow up about a refund. Call ${PUBLIC_PHONE.display} with questions.`,
        "",
        "— Ember Sauna Co.",
      ].join("\n");
    case "customer_cancellation":
      return [
        `Hi ${payload.customerName},`,
        "",
        "Your Ember booking has been canceled.",
        "",
        ...essentials,
        "",
        `Call ${PUBLIC_PHONE.display} if you need help rebooking.`,
        "",
        "— Ember Sauna Co.",
      ].join("\n");
    case "owner_cancellation":
      return ["An Ember booking was canceled.", ...essentials].join("\n");
  }
}

export function bookingEmailHtml(kind: BookingEmailKind, payload: BookingEmailPayload) {
  const subjects = bookingEmailSubjects(payload);
  const intro = introCopy(kind, payload);
  const rows = [
    ["Reference", payload.reference],
    ["Guest", payload.customerName],
    ["Phone", payload.phone],
    ["Email", payload.customerEmail],
    ["Check-in", formatEmailWallTime(payload.checkInAt)],
    ["Check-out", formatEmailWallTime(payload.checkOutAt)],
    ["Delivery", payload.address],
    ["Amount", formatCurrency(payload.totalCents)],
    ["Payment", payload.paymentStatus],
    ["Status", payload.statusLabel],
  ];

  const detailRows = rows
    .map(
      ([label, value]) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #2a2b26;color:${BRAND.muted};font-size:13px;width:120px;vertical-align:top;">${escapeHtml(label)}</td>
        <td style="padding:10px 0;border-bottom:1px solid #2a2b26;color:${BRAND.cream};font-size:14px;vertical-align:top;">${escapeHtml(value)}</td>
      </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(subjects[kind])}</title></head>
<body style="margin:0;padding:0;background:${BRAND.charcoal};color:${BRAND.cream};font-family:Georgia,'Times New Roman',serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${BRAND.charcoal};padding:28px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:${BRAND.panel};border:1px solid ${BRAND.rule};">
        <tr><td style="padding:28px 28px 12px;">
          <p style="margin:0 0 8px;color:${BRAND.gold};letter-spacing:0.14em;text-transform:uppercase;font-size:11px;font-family:Helvetica,Arial,sans-serif;">Ember Sauna Co.</p>
          <h1 style="margin:0;font-size:26px;line-height:1.25;font-weight:normal;color:${BRAND.cream};">${escapeHtml(headline(kind))}</h1>
          <p style="margin:14px 0 0;color:${BRAND.muted};font-size:15px;line-height:1.55;font-family:Helvetica,Arial,sans-serif;">${escapeHtml(intro)}</p>
          ${customerAgreementHtmlNote(kind)}
        </td></tr>
        <tr><td style="padding:8px 28px 0;"><div style="height:1px;background:${BRAND.rule};opacity:0.7;"></div></td></tr>
        <tr><td style="padding:8px 28px 20px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-family:Helvetica,Arial,sans-serif;">
            ${detailRows}
          </table>
        </td></tr>
        <tr><td style="padding:0 28px 28px;font-family:Helvetica,Arial,sans-serif;color:${BRAND.muted};font-size:13px;line-height:1.5;">
          <p style="margin:0;">${escapeHtml(COMPANY_ADDRESS.formatted)}</p>
          <p style="margin:8px 0 0;"><a href="${PUBLIC_PHONE.href}" style="color:${BRAND.gold};text-decoration:none;">${escapeHtml(PUBLIC_PHONE.display)}</a> · www.mobilesaunarent.com</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

const PLAIN_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Strip one layer of wrapping quotes often pasted into Vercel env values.
 * Does not alter display-name From strings like `Ember <bookings@domain>`.
 */
export function stripEnvWrappingQuotes(value: string) {
  const trimmed = value.trim();
  if (trimmed.length >= 2) {
    const first = trimmed[0];
    const last = trimmed[trimmed.length - 1];
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return trimmed.slice(1, -1).trim();
    }
  }
  return trimmed;
}

/** Extract a bare address from `owner@x.com` or `Name <owner@x.com>`. */
export function extractEmailAddress(value: string) {
  const trimmed = stripEnvWrappingQuotes(value);
  if (!trimmed) return null;
  const angled = trimmed.match(/<([^<>@\s]+@[^<>@\s]+\.[^<>@\s]+)>/);
  const candidate = (angled?.[1] ?? trimmed).trim().toLowerCase();
  return PLAIN_EMAIL_RE.test(candidate) ? candidate : null;
}

/** Business-owner inbox from env. Never the customer's booking-form email. */
export function resolveOwnerNotifyEmail(env: EmailEnv = process.env as EmailEnv) {
  return extractEmailAddress(env.BOOKING_NOTIFY_EMAIL ?? "")
    || extractEmailAddress(env.ADMIN_EMAIL ?? "");
}

export function resolveFromEmail(env: EmailEnv = process.env as EmailEnv) {
  const from = stripEnvWrappingQuotes(env.RESEND_FROM_EMAIL ?? "");
  if (!from) return null;
  // Allow "Name <addr@domain>" (Resend-supported) or a bare address.
  if (PLAIN_EMAIL_RE.test(from.toLowerCase())) return from;
  if (extractEmailAddress(from)) return from;
  return null;
}

/** Domain portion of RESEND_FROM_EMAIL for ops logs (never logs the API key). */
export function resolveFromDomain(env: EmailEnv = process.env as EmailEnv) {
  const from = resolveFromEmail(env);
  if (!from) return null;
  const address = extractEmailAddress(from);
  const domain = address?.split("@")[1] ?? null;
  return domain || null;
}

export function isBookingEmailConfigured(env: EmailEnv = process.env as EmailEnv) {
  return Boolean(env.RESEND_API_KEY?.trim() && resolveFromEmail(env));
}

export async function sendBookingEmail(
  kind: BookingEmailKind,
  payload: BookingEmailPayload,
  options: {
    env?: EmailEnv;
    mailer?: ResendMailer;
    to?: string | null;
  } = {},
): Promise<EmailSendResult> {
  const env = options.env ?? (process.env as EmailEnv);
  const apiKey = env.RESEND_API_KEY?.trim() ?? "";
  const from = resolveFromEmail(env);
  const to = (options.to ?? defaultRecipient(kind, payload, env))?.trim().toLowerCase() || null;

  if (!apiKey || !from) {
    console.info(`[booking-email] skip ${kind} for ${payload.reference}: Resend is not configured`);
    return { kind, sent: false, skipped: "unconfigured" };
  }
  if (!to) {
    console.info(`[booking-email] skip ${kind} for ${payload.reference}: missing recipient`);
    return { kind, sent: false, skipped: "missing_recipient" };
  }

  const mailer = options.mailer ?? new Resend(apiKey);
  const subjects = bookingEmailSubjects(payload);
  const fromDomain = resolveFromDomain(env);

  try {
    const response = await mailer.emails.send(
      {
        from,
        to,
        subject: subjects[kind],
        html: bookingEmailHtml(kind, payload),
        text: bookingEmailText(kind, payload),
        headers: {
          "X-Entity-Ref-ID": `${payload.reference}:${kind}`,
        },
      },
      { idempotencyKey: `ember-${payload.reference}-${kind}`.slice(0, 256) },
    );
    if (response.error) {
      const reason = classifyResendFailure(response.error);
      console.error(
        formatResendFailureLog(`booking-email:${kind}`, response.error, {
          reference: payload.reference,
          fromDomain,
          toHost: to.split("@")[1] ?? null,
        }),
      );
      return { kind, sent: false, error: response.error.message, reason, fromDomain };
    }
    return { kind, sent: true, fromDomain };
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown email error";
    const reason = classifyResendFailure({ message });
    console.error(
      formatResendFailureLog(`booking-email:${kind}`, { message }, {
        reference: payload.reference,
        fromDomain,
        toHost: to.split("@")[1] ?? null,
      }),
    );
    return { kind, sent: false, error: message, reason, fromDomain };
  }
}

export async function notifyBookingSubmitted(
  payload: BookingEmailPayload,
  options: { env?: EmailEnv; mailer?: ResendMailer } = {},
) {
  return notifyBookingCreated(payload, { ...options, customerEmail: "acknowledgment" });
}

/** Owner notify plus the customer email matching create outcome (pending ack vs confirmed). */
export async function notifyBookingCreated(
  payload: BookingEmailPayload,
  options: {
    env?: EmailEnv;
    mailer?: ResendMailer;
    customerEmail?: "acknowledgment" | "confirmation";
  } = {},
) {
  const customerKind = options.customerEmail === "confirmation"
    ? "customer_confirmation"
    : "customer_acknowledgment";
  return Promise.all([
    sendBookingEmail("owner_new_booking", payload, options),
    sendBookingEmail(customerKind, payload, options),
  ]);
}

export async function notifyBookingConfirmed(
  payload: BookingEmailPayload,
  options: { env?: EmailEnv; mailer?: ResendMailer } = {},
) {
  return sendBookingEmail("customer_confirmation", payload, options);
}

export async function notifyBookingRejected(
  payload: BookingEmailPayload,
  options: { env?: EmailEnv; mailer?: ResendMailer } = {},
) {
  return sendBookingEmail("customer_rejection", payload, options);
}

export async function notifyBookingCanceled(
  payload: BookingEmailPayload,
  options: { env?: EmailEnv; mailer?: ResendMailer } = {},
) {
  return Promise.all([
    sendBookingEmail("customer_cancellation", payload, options),
    sendBookingEmail("owner_cancellation", payload, options),
  ]);
}

export function toBookingEmailPayload(input: {
  reference: string;
  customerName: string;
  email: string;
  phone: string;
  checkInAt: Date | string;
  checkOutAt: Date | string;
  deliveryAddress: string;
  city: string;
  state: string;
  postalCode: string;
  totalCents: number;
  paymentStatus: string;
  statusLabel: string;
}): BookingEmailPayload {
  return {
    reference: input.reference,
    customerName: input.customerName,
    customerEmail: input.email,
    phone: input.phone,
    checkInAt: typeof input.checkInAt === "string" ? input.checkInAt : input.checkInAt.toISOString(),
    checkOutAt: typeof input.checkOutAt === "string" ? input.checkOutAt : input.checkOutAt.toISOString(),
    address: `${input.deliveryAddress}, ${input.city}, ${input.state} ${input.postalCode}`,
    totalCents: input.totalCents,
    paymentStatus: input.paymentStatus,
    statusLabel: input.statusLabel,
  };
}

function defaultRecipient(kind: BookingEmailKind, payload: BookingEmailPayload, env: EmailEnv) {
  // Owner notices → BOOKING_NOTIFY_EMAIL / ADMIN_EMAIL.
  // Customer ack / confirmation / rejection / cancellation → Booking.email (payload.customerEmail).
  if (kind === "owner_new_booking" || kind === "owner_cancellation") {
    return resolveOwnerNotifyEmail(env);
  }
  return payload.customerEmail;
}

function headline(kind: BookingEmailKind) {
  switch (kind) {
    case "owner_new_booking":
      return "New booking request";
    case "customer_acknowledgment":
      return "Request received";
    case "customer_confirmation":
      return "Booking confirmed";
    case "customer_rejection":
      return "Request not accepted";
    case "customer_cancellation":
    case "owner_cancellation":
      return "Booking canceled";
  }
}

function introCopy(kind: BookingEmailKind, payload: BookingEmailPayload) {
  switch (kind) {
    case "owner_new_booking":
      return isConfirmedStatus(payload.statusLabel)
        ? "A customer completed a booking. It is confirmed and on the schedule."
        : "A customer submitted a paid booking request. Review it in admin to approve or reject.";
    case "customer_acknowledgment":
      return `Hi ${payload.customerName}, thanks for choosing Ember. Your request is pending review.`;
    case "customer_confirmation":
      return payload.totalCents === 0
        ? `Hi ${payload.customerName}, your rental is confirmed. Your promo covered the total.`
        : `Hi ${payload.customerName}, your rental is confirmed and payment was received.`;
    case "customer_rejection":
      return `Hi ${payload.customerName}, we reviewed your request and cannot accept it as submitted.`;
    case "customer_cancellation":
      return `Hi ${payload.customerName}, your Ember booking has been canceled.`;
    case "owner_cancellation":
      return "This booking was canceled and the rental window is free again.";
  }
}

function isConfirmedStatus(statusLabel: string) {
  const normalized = statusLabel.trim().toLowerCase();
  return normalized === "awaiting delivery" || normalized === "confirmed";
}

function customerAgreementHtmlNote(kind: BookingEmailKind) {
  if (kind !== "customer_acknowledgment" && kind !== "customer_confirmation") return "";
  return `<p style="margin:16px 0 0;color:${BRAND.cream};font-size:14px;line-height:1.55;font-family:Helvetica,Arial,sans-serif;">${escapeHtml(AGREEMENT_EMAIL_NOTE)} <a href="${AGREEMENT_URL}" style="color:${BRAND.gold};">${escapeHtml("Review safety instructions")}</a>.</p>`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
