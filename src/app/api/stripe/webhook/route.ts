import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { applySucceededStripePayment } from "@/lib/payment-ledger";
import { finalizePaidCheckoutSafely } from "@/lib/paid-checkout";
import { classifyPaidFailure } from "@/lib/paid-checkout-rescue";
import { getStripe, getStripeWebhookSecret } from "@/lib/stripe-server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const secret = await getStripeWebhookSecret();
  const signature = request.headers.get("stripe-signature") ?? "";
  if (!secret || !signature) {
    return NextResponse.json({ error: "stripe" }, { status: 400 });
  }
  const payload = await request.text();
  let event: Stripe.Event;
  try {
    const stripe = await getStripe();
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return NextResponse.json({ error: "stripe" }, { status: 400 });
  }

  try {

    if (event.type === "payment_intent.succeeded") {
      const intent = event.data.object;
      const charged = intent.amount_received > 0 ? intent.amount_received : intent.amount;
      const purpose = intent.metadata?.purpose ?? "deposit";
      if (purpose === "balance" && intent.metadata?.bookingId) {
        await applySucceededStripePayment({
          bookingId: intent.metadata.bookingId,
          kind: "BALANCE",
          method: intent.metadata.method === "TERMINAL" ? "TERMINAL" : "CARD",
          amountCents: charged,
          stripePaymentIntentId: intent.id,
          idempotencyKey: `pi:${intent.id}`,
        });
      } else {
        await finalizePaidCheckoutSafely(intent.id, charged);
      }
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const bookingId = session.metadata?.bookingId;
      const amount = session.amount_total ?? 0;
      if (bookingId && session.payment_status === "paid" && amount > 0) {
        const paymentIntentId =
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id ?? null;
        await applySucceededStripePayment({
          bookingId,
          kind: "BALANCE",
          method: "PAYMENT_LINK",
          amountCents: amount,
          stripePaymentIntentId: paymentIntentId,
          stripeCheckoutSessionId: session.id,
          idempotencyKey: `cs:${session.id}`,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    // Cases that retrying cannot fix were already logged and sent to the owner; stop Stripe's retries.
    if (classifyPaidFailure(error) === "alert") return NextResponse.json({ received: true });
    // Anything else (database or Stripe trouble): fail so Stripe retries later. Already logged.
    console.error(`[stripe-webhook] ${event.type} ${event.id} failed`, error);
    return NextResponse.json({ error: "stripe" }, { status: 500 });
  }
}
