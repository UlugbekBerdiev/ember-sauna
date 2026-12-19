import { NextResponse } from "next/server";
import { getAppPaymentSettings } from "@/lib/payment-settings";
import { getPaymentMode, getPublishableKeyForMode } from "@/lib/stripe-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const mode = await getPaymentMode().catch((): "test" | "live" => "test");
  const publishableKey = getPublishableKeyForMode(mode);

  try {
    const settings = await getAppPaymentSettings();
    return NextResponse.json({
      depositPercent: settings.depositPercent,
      paymentMode: mode,
      publishableKey,
      testMode: mode === "test",
      publishableKeyConfigured: Boolean(publishableKey),
    });
  } catch {
    // Still return the publishable key if present — DB settings failure must not hide Stripe config.
    return NextResponse.json({
      depositPercent: 30,
      paymentMode: mode,
      publishableKey,
      testMode: mode === "test",
      publishableKeyConfigured: Boolean(publishableKey),
    });
  }
}
