import { requireAdmin } from "@/lib/admin-session";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/admin/print-button";
import { prisma } from "@/lib/db";

export default async function AdminAcceptedAgreementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id },
    select: {
      id: true,
      reference: true,
      customerName: true,
      email: true,
      agreementAccepted: true,
      agreementVersion: true,
      agreementTitle: true,
      agreementAcceptedAt: true,
      agreementTextSnapshot: true,
    },
  });
  if (!booking || !booking.agreementAccepted || !booking.agreementTextSnapshot) {
    notFound();
  }

  return (
    <div className="admin-agreement-print">
      <div className="admin-detail-heading admin-agreement-toolbar">
        <Link href={`/admin/bookings/${booking.id}`} aria-label="Back to booking">‹</Link>
        <h1>Accepted agreement · {booking.reference}</h1>
        <PrintButton />
      </div>
      <section className="admin-panel">
        <p><span className="admin-label">Guest</span> {booking.customerName}</p>
        <p><span className="admin-label">Email</span> {booking.email}</p>
        <p><span className="admin-label">Version</span> {booking.agreementVersion}</p>
        <p><span className="admin-label">Title</span> {booking.agreementTitle}</p>
        <p>
          <span className="admin-label">Accepted at (UTC)</span>{" "}
          {booking.agreementAcceptedAt?.toISOString()}
        </p>
        <hr className="gold-rule" />
        <pre className="admin-agreement-text">{booking.agreementTextSnapshot}</pre>
      </section>
    </div>
  );
}
