import { NextResponse } from "next/server";
import { applySucceededStripePayment } from "@/lib/payment-ledger";
import { finalizePaidCheckout } from "@/lib/promo";
import { getStripe, getStripeWebhookSecret } from "@/lib/stripe-server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const secret = await getStripeWebhookSecret();
  const signature = request.headers.get("stripe-signature") ?? "";
  if (!secret || !signature) {
    return NextResponse.json({ error: "stripe" }, { status: 400 });
  }
  const payload = await request.text();
  try {
    const stripe = await getStripe();
    const event = stripe.webhooks.constructEvent(payload, signature, secret);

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
        await finalizePaidCheckout(intent.id, charged);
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
  } catch {
    return NextResponse.json({ error: "stripe" }, { status: 400 });
  }
}
