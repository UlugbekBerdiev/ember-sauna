import { Resend } from "resend";
import {
  isBookingEmailConfigured,
  resolveFromDomain,
  resolveFromEmail,
  resolveOwnerNotifyEmail,
  type ResendMailer,
} from "@/lib/booking-email";
import { classifyResendFailure, formatResendFailureLog, type ResendFailureReason } from "@/lib/resend-failure";
import { COMPANY_ADDRESS, PUBLIC_PHONE } from "@/lib/site-contact";

export type ContactMessageInput = {
  name: string;
  email: string;
  phone?: string;
  message: string;
};

export type ContactEmailResult = {
  sent: boolean;
  skipped?: "unconfigured" | "missing_recipient" | "invalid";
  error?: string;
  reason?: ResendFailureReason;
  /** Non-secret domain portion of RESEND_FROM_EMAIL for ops diagnosis. */
  fromDomain?: string | null;
};

type EmailEnv = Record<string, string | undefined>;

const BRAND = {
  charcoal: "#141512",
  panel: "#1c1d19",
  gold: "#c4a16d",
  muted: "#b5b1a7",
  rule: "#86663d",
  cream: "#f3eee4",
} as const;

export function normalizeContactMessage(input: ContactMessageInput) {
  const name = input.name.trim().slice(0, 80);
  const email = input.email.trim().toLowerCase().slice(0, 120);
  const phone = (input.phone ?? "").trim().slice(0, 40);
  const message = input.message.trim().slice(0, 4000);
  if (
    name.length < 1
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || message.length < 1
  ) {
    return null;
  }
  return { name, email, phone, message };
}

export function contactMessageText(input: ReturnType<typeof normalizeContactMessage> & object) {
  return [
    "New contact form message from the Ember website.",
    "",
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    `Phone: ${input.phone || "—"}`,
    "",
    input.message,
    "",
    `Reply directly to ${input.email}.`,
  ].join("\n");
}

export function contactMessageHtml(input: NonNullable<ReturnType<typeof normalizeContactMessage>>) {
  const rows = [
    ["Name", input.name],
    ["Email", input.email],
    ["Phone", input.phone || "—"],
  ]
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
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Contact message</title></head>
<body style="margin:0;padding:0;background:${BRAND.charcoal};color:${BRAND.cream};font-family:Georgia,'Times New Roman',serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${BRAND.charcoal};padding:28px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:${BRAND.panel};border:1px solid ${BRAND.rule};">
        <tr><td style="padding:28px 28px 12px;">
          <p style="margin:0 0 8px;color:${BRAND.gold};letter-spacing:0.14em;text-transform:uppercase;font-size:11px;font-family:Helvetica,Arial,sans-serif;">Ember Sauna Co.</p>
          <h1 style="margin:0;font-size:26px;line-height:1.25;font-weight:normal;color:${BRAND.cream};">Website contact message</h1>
          <p style="margin:14px 0 0;color:${BRAND.muted};font-size:15px;line-height:1.55;font-family:Helvetica,Arial,sans-serif;">Reply to this email to answer ${escapeHtml(input.name)} directly.</p>
        </td></tr>
        <tr><td style="padding:8px 28px 0;"><div style="height:1px;background:${BRAND.rule};opacity:0.7;"></div></td></tr>
        <tr><td style="padding:8px 28px 12px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-family:Helvetica,Arial,sans-serif;">
            ${rows}
          </table>
        </td></tr>
        <tr><td style="padding:4px 28px 24px;font-family:Helvetica,Arial,sans-serif;color:${BRAND.cream};font-size:15px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(input.message)}</td></tr>
        <tr><td style="padding:0 28px 28px;font-family:Helvetica,Arial,sans-serif;color:${BRAND.muted};font-size:13px;line-height:1.5;">
          <p style="margin:0;">${escapeHtml(COMPANY_ADDRESS.formatted)}</p>
          <p style="margin:8px 0 0;"><a href="${PUBLIC_PHONE.href}" style="color:${BRAND.gold};text-decoration:none;">${escapeHtml(PUBLIC_PHONE.display)}</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export async function sendContactMessage(
  input: ContactMessageInput,
  options: {
    env?: EmailEnv;
    mailer?: ResendMailer;
  } = {},
): Promise<ContactEmailResult> {
  const env = options.env ?? (process.env as EmailEnv);
  const normalized = normalizeContactMessage(input);
  if (!normalized) {
    return { sent: false, skipped: "invalid" };
  }

  const fromDomain = resolveFromDomain(env);

  if (!isBookingEmailConfigured(env)) {
    console.info("[contact-email] skip: Resend is not configured");
    return { sent: false, skipped: "unconfigured", fromDomain };
  }

  const to = resolveOwnerNotifyEmail(env);
  const from = resolveFromEmail(env);
  if (!to || !from) {
    console.info("[contact-email] skip: missing owner recipient or from address");
    return { sent: false, skipped: "missing_recipient", fromDomain };
  }

  const apiKey = env.RESEND_API_KEY?.trim() ?? "";
  const mailer = options.mailer ?? new Resend(apiKey);

  try {
    const response = await mailer.emails.send({
      from,
      to,
      replyTo: normalized.email,
      subject: `Contact form: ${normalized.name}`,
      text: contactMessageText(normalized),
      html: contactMessageHtml(normalized),
      headers: {
        "X-Entity-Ref-ID": `contact:${normalized.email}:${Date.now()}`,
      },
    });
    if (response.error) {
      const reason = classifyResendFailure(response.error);
      console.error(
        formatResendFailureLog("contact-email", response.error, {
          fromDomain,
          toHost: to.split("@")[1] ?? null,
        }),
      );
      return { sent: false, error: response.error.message, reason, fromDomain };
    }
    return { sent: true, fromDomain };
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown email error";
    const reason = classifyResendFailure({ message });
    console.error(
      formatResendFailureLog("contact-email", { message }, {
        fromDomain,
        toHost: to.split("@")[1] ?? null,
      }),
    );
    return { sent: false, error: message, reason, fromDomain };
  }
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
