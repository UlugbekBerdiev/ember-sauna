import { NextResponse } from "next/server";
import { promoResponse, readBody } from "@/lib/checkout-body";
import { rejectsCrossSitePost } from "@/lib/form-post";
import { PromoError } from "@/lib/promo";
import { finalizePaidCheckoutSafely } from "@/lib/paid-checkout";
import { classifyPaidFailure } from "@/lib/paid-checkout-rescue";
import { readSucceededCharge } from "@/lib/stripe-server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (rejectsCrossSitePost(request)) {
    return NextResponse.json({ error: "retry" }, { status: 403 });
  }
  const body = await readBody(request);
  if (!body) return NextResponse.json({ error: "invalid" }, { status: 400 });
  let charge: Awaited<ReturnType<typeof readSucceededCharge>>;
  try {
    charge = await readSucceededCharge(String(body.paymentIntentId ?? ""));
  } catch (error) {
    if (error instanceof PromoError) return promoResponse(error);
    console.error("checkout complete: could not read the payment", error);
    return NextResponse.json(
      { error: "payment", message: "We could not confirm that payment. Please try again, or call (443) 537-0266." },
      { status: 502 },
    );
  }
  try {
    const outcome = await finalizePaidCheckoutSafely(charge.id, charge.chargedCents);
    if (outcome.status === "refunded") {
      return NextResponse.json({ error: "refunded", message: outcome.message }, { status: 409 });
    }
    return NextResponse.json({ reference: outcome.reference });
  } catch (error) {
    // The card is charged at this point, so never leave the customer guessing.
    const kind = classifyPaidFailure(error);
    if (kind === "alert" && error instanceof Error) {
      return NextResponse.json(
        { error: "review", message: `${error.message} Your card was charged and we have been alerted. We will contact you to sort it out.` },
        { status: 400 },
      );
    }
    if (kind === "retry") {
      return NextResponse.json(
        {
          error: "saving",
          message: "Your payment went through and we are still saving your booking. You do not need to pay again. We will email your confirmation shortly. If you do not hear from us, call (443) 537-0266.",
        },
        { status: 503 },
      );
    }
    return promoResponse(error);
  }
}
