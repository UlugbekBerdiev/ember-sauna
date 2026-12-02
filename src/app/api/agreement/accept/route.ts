import { NextResponse } from "next/server";
import { acceptAgreementByInviteToken } from "@/lib/agreement-invite";
import { AGREEMENT_REQUIRED_MESSAGE, hasAcceptedAgreement } from "@/lib/customer-agreement";
import { readBody } from "@/lib/checkout-body";
import { rejectsCrossSitePost } from "@/lib/form-post";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (rejectsCrossSitePost(request)) {
    return NextResponse.json({ error: "retry" }, { status: 403 });
  }
  const body = await readBody(request);
  if (!body) return NextResponse.json({ error: "invalid" }, { status: 400 });
  if (!hasAcceptedAgreement(body)) {
    return NextResponse.json(
      { error: "agreement", message: AGREEMENT_REQUIRED_MESSAGE },
      { status: 400 },
    );
  }
  const token = String(body.token ?? "");
  const result = await acceptAgreementByInviteToken(token);
  if (!result.ok) {
    const message = result.error === "missing"
      ? "This agreement link is invalid or expired."
      : result.error === "invalid"
        ? "This agreement link is invalid."
        : "The agreement could not be saved. Refresh and try again.";
    return NextResponse.json({ error: result.error, message }, { status: 400 });
  }
  return NextResponse.json({
    accepted: true,
    alreadyAccepted: result.alreadyAccepted,
    reference: result.booking.reference,
  });
}
