import { NextResponse } from "next/server";
import { getAppPaymentSettings } from "@/lib/payment-settings";
import { getPaymentMode, getPublishableKeyForMode } from "@/lib/stripe-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await getAppPaymentSettings();
    const mode = await getPaymentMode();
    const publishableKey = getPublishableKeyForMode(mode);
    return NextResponse.json({
      depositPercent: settings.depositPercent,
      paymentMode: mode,
      publishableKey,
      testMode: mode === "test",
    });
  } catch {
    return NextResponse.json({
      depositPercent: 30,
      paymentMode: "test",
      publishableKey: "",
      testMode: true,
    });
  }
}
