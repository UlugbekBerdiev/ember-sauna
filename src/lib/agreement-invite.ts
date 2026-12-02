import "server-only";

import { randomBytes } from "node:crypto";
import { Resend } from "resend";
import {
  AGREEMENT_FULL_TITLE,
  AGREEMENT_TITLE,
  stampAgreementAcceptance,
} from "@/lib/customer-agreement";
import { prisma } from "@/lib/db";
import { PUBLIC_PHONE } from "@/lib/site-contact";

export async function ensureAgreementInviteToken(bookingId: string) {
  const existing = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      agreementAccepted: true,
      agreementInviteToken: true,
      email: true,
      customerName: true,
      reference: true,
    },
  });
  if (!existing) return null;
  if (existing.agreementAccepted) {
    return { ...existing, created: false as const, alreadyAccepted: true as const };
  }
  if (existing.agreementInviteToken) {
    return {
      ...existing,
      created: false as const,
      alreadyAccepted: false as const,
    };
  }
  const token = randomBytes(24).toString("hex");
  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: { agreementInviteToken: token },
    select: {
      id: true,
      agreementAccepted: true,
      agreementInviteToken: true,
      email: true,
      customerName: true,
      reference: true,
    },
  });
  return { ...updated, created: true as const, alreadyAccepted: false as const };
}

export async function markAgreementInviteSent(bookingId: string) {
  await prisma.booking.update({
    where: { id: bookingId },
    data: { agreementInviteSentAt: new Date() },
  });
}

export async function acceptAgreementByInviteToken(token: string) {
  const clean = token.trim();
  if (!/^[a-f0-9]{32,64}$/i.test(clean)) {
    return { ok: false as const, error: "invalid" as const };
  }
  const booking = await prisma.booking.findUnique({
    where: { agreementInviteToken: clean },
    select: {
      id: true,
      reference: true,
      customerName: true,
      email: true,
      agreementAccepted: true,
      agreementVersion: true,
      agreementAcceptedAt: true,
      paymentStatus: true,
    },
  });
  if (!booking) return { ok: false as const, error: "missing" as const };
  if (booking.agreementAccepted) {
    return {
      ok: true as const,
      alreadyAccepted: true as const,
      booking,
    };
  }

  const stamped = stampAgreementAcceptance();
  const updated = await prisma.booking.updateMany({
    where: {
      id: booking.id,
      agreementAccepted: false,
      agreementInviteToken: clean,
    },
    data: {
      agreementAccepted: true,
      agreementVersion: stamped.agreementVersion,
      agreementTitle: stamped.agreementTitle,
      agreementAcceptedAt: new Date(stamped.agreementAcceptedAt),
      agreementTextSnapshot: stamped.agreementTextSnapshot,
    },
  });
  if (updated.count !== 1) {
    const again = await prisma.booking.findUnique({
      where: { id: booking.id },
      select: {
        id: true,
        reference: true,
        customerName: true,
        email: true,
        agreementAccepted: true,
        agreementVersion: true,
        agreementAcceptedAt: true,
        paymentStatus: true,
      },
    });
    if (again?.agreementAccepted) {
      return { ok: true as const, alreadyAccepted: true as const, booking: again };
    }
    return { ok: false as const, error: "conflict" as const };
  }

  return {
    ok: true as const,
    alreadyAccepted: false as const,
    booking: {
      ...booking,
      agreementAccepted: true,
      agreementVersion: stamped.agreementVersion,
      agreementAcceptedAt: new Date(stamped.agreementAcceptedAt),
    },
  };
}

export async function sendAgreementInviteEmail(input: {
  to: string;
  customerName: string;
  reference: string;
  inviteUrl: string;
  env?: Record<string, string | undefined>;
  mailer?: {
    emails: {
      send: (payload: {
        from: string;
        to: string;
        subject: string;
        html: string;
        text: string;
      }) => Promise<{ error: { message: string } | null }>;
    };
  };
}) {
  const env = input.env ?? (process.env as Record<string, string | undefined>);
  const apiKey = env.RESEND_API_KEY?.trim() ?? "";
  const from = (env.RESEND_FROM_EMAIL ?? "").trim();
  if (!apiKey || !from) {
    return { sent: false as const, skipped: "unconfigured" as const };
  }
  const mailer = input.mailer ?? new Resend(apiKey);
  const subject = `Please review your Ember Customer Agreement (${input.reference})`;
  const text = [
    `Hi ${input.customerName},`,
    "",
    `Please review and accept the ${AGREEMENT_FULL_TITLE} for booking ${input.reference} before your rental is ready for use.`,
    "",
    `Open the agreement: ${input.inviteUrl}`,
    "",
    `Questions? Call ${PUBLIC_PHONE.display}.`,
    "",
    "— Ember Sauna Co.",
  ].join("\n");
  const html = `<p>Hi ${escapeHtml(input.customerName)},</p>
<p>Please review and accept the <strong>${escapeHtml(AGREEMENT_TITLE)}</strong> for booking <strong>${escapeHtml(input.reference)}</strong> before your rental is ready for use.</p>
<p><a href="${escapeHtml(input.inviteUrl)}">Review and accept the Customer Agreement</a></p>
<p>Questions? Call <a href="${PUBLIC_PHONE.href}">${escapeHtml(PUBLIC_PHONE.display)}</a>.</p>
<p>— Ember Sauna Co.</p>`;

  const response = await mailer.emails.send({
    from,
    to: input.to.trim().toLowerCase(),
    subject,
    html,
    text,
  });
  if (response.error) {
    return { sent: false as const, error: response.error.message };
  }
  return { sent: true as const };
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
