import Link from "next/link";
import { notFound } from "next/navigation";
import { AgreementDocument } from "@/components/agreement-document";
import { InviteAgreementForm } from "@/components/invite-agreement-form";
import { PageFrame } from "@/components/page-frame";
import { AGREEMENT_FULL_TITLE, bookingReadyForUse } from "@/lib/customer-agreement";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AgreementInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const booking = await prisma.booking.findUnique({
    where: { agreementInviteToken: token },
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
  if (!booking) notFound();

  const ready = bookingReadyForUse({
    paymentStatus: booking.paymentStatus,
    agreementAccepted: booking.agreementAccepted,
  });

  return (
    <PageFrame
      eyebrow={`Booking ${booking.reference}`}
      title="Customer agreement"
      intro={AGREEMENT_FULL_TITLE}
    >
      <section className="section">
        <div className="narrow">
          <p>
            Guest: <strong>{booking.customerName}</strong> · {booking.email}
          </p>
          {booking.agreementAccepted ? (
            <div className="checkout-placeholder">
              <p className="eyebrow">Agreement accepted</p>
              <p>
                Version {booking.agreementVersion} was accepted
                {booking.agreementAcceptedAt
                  ? ` on ${booking.agreementAcceptedAt.toISOString()}`
                  : ""}
                .{" "}
                {ready
                  ? "Payment and agreement are both on file — this booking is ready for use."
                  : "Agreement is on file. Payment still needs to be completed before the booking is ready for use."}
              </p>
              <Link className="link-arrow" href="/agreement">
                View current safety instructions →
              </Link>
            </div>
          ) : (
            <InviteAgreementForm token={token} />
          )}
          <hr className="gold-rule" />
          <AgreementDocument />
        </div>
      </section>
    </PageFrame>
  );
}
