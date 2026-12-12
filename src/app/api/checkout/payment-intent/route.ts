import { NextResponse } from "next/server";
import { policyAcceptanceResponse, promoResponse, readBody, readDates } from "@/lib/checkout-body";
import { stampAgreementAcceptance } from "@/lib/customer-agreement";
import { rejectsCrossSitePost } from "@/lib/form-post";
import { calculateDepositCents } from "@/lib/payment-math";
import { getAppPaymentSettings } from "@/lib/payment-settings";
import { PromoError, previewCheckout, rememberCheckout, type RedeemInput } from "@/lib/promo";
import { getStripe } from "@/lib/stripe-server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (rejectsCrossSitePost(request)) {
    return NextResponse.json({ error: "retry" }, { status: 403 });
  }
  const body = await readBody(request);
  if (!body) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const policyError = policyAcceptanceResponse(body);
  if (policyError) return policyError;
  const input = readCheckout(body);
  try {
    const preview = await previewCheckout(input);
    const settings = await getAppPaymentSettings();
    const depositPercent = settings.depositPercent;
    const totalCents = preview.amountDue;
    if (totalCents === 0) {
      return NextResponse.json({ free: true });
    }
    const depositCents = calculateDepositCents(totalCents, depositPercent);
    if (depositCents < 50) {
      throw new PromoError("balance", "The deposit is below the card minimum.");
    }
    const stripe = await getStripe();
    const intent = await stripe.paymentIntents.create({
      amount: depositCents,
      currency: "usd",
      automatic_payment_methods: { enabled: true },
      receipt_email: input.email.trim().toLowerCase(),
      metadata: {
        purpose: "deposit",
        depositPercent: String(depositPercent),
        totalCents: String(totalCents),
        depositCents: String(depositCents),
        promoCode: preview.promo?.code ?? "",
        agreementVersion: input.agreement?.agreementVersion ?? "",
      },
    });
    if (!intent.client_secret) {
      throw new PromoError("stripe", "Card payment could not be started.");
    }
    await rememberCheckout(intent.id, input, {
      depositCents,
      totalCents,
      depositPercent,
      promoCode: preview.promo?.code ?? null,
    });
    return NextResponse.json({
      clientSecret: intent.client_secret,
      depositCents,
      totalCents,
      depositPercent,
      remainingCents: totalCents - depositCents,
    });
  } catch (error) {
    return promoResponse(error);
  }
}

function readCheckout(body: Record<string, unknown>): RedeemInput {
  return {
    code: String(body.code ?? ""),
    dates: readDates(body.dates),
    checkInTime: String(body.checkInTime ?? ""),
    checkOutTime: String(body.checkOutTime ?? ""),
    firstName: String(body.firstName ?? ""),
    lastName: String(body.lastName ?? ""),
    email: String(body.email ?? ""),
    phone: String(body.phone ?? ""),
    address: String(body.address ?? ""),
    city: String(body.city ?? ""),
    state: String(body.state ?? ""),
    zip: String(body.zip ?? ""),
    notes: String(body.notes ?? ""),
    agreement: stampAgreementAcceptance(),
  };
}
