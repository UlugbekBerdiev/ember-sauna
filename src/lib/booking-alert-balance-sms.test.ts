import { describe, expect, it, vi } from "vitest";
import { sendBalancePaymentLinkSms, toE164 } from "./booking-alert";

describe("sendBalancePaymentLinkSms", () => {
  it("sends the Checkout URL to the customer phone when Twilio is configured", async () => {
    let requestBody = "";
    const fetchImpl = (async (_url: string | URL | Request, init?: RequestInit) => {
      requestBody = decodeURIComponent(String(init?.body ?? ""));
      return new Response(null, { status: 201 });
    }) as typeof fetch;
    const result = await sendBalancePaymentLinkSms(
      {
        phone: "5551234567",
        reference: "ESABC123",
        amountLabel: "$245.00",
        checkoutUrl: "https://checkout.stripe.com/c/pay/cs_test_123",
      },
      {
        TWILIO_ACCOUNT_SID: "ACaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        TWILIO_AUTH_TOKEN: "token",
        TWILIO_FROM_NUMBER: "+15550001111",
      },
      fetchImpl,
    );
    expect(result.sent).toBe(true);
    expect(requestBody).toContain("ESABC123");
    expect(requestBody).toContain("https://checkout.stripe.com/c/pay/cs_test_123");
    expect(requestBody).toContain(toE164("5551234567"));
  });

  it("skips quietly when Twilio is not configured", async () => {
    const fetchImpl = vi.fn();
    const result = await sendBalancePaymentLinkSms(
      {
        phone: "5551234567",
        reference: "ESABC123",
        amountLabel: "$245.00",
        checkoutUrl: "https://checkout.stripe.com/c/pay/cs_test_123",
      },
      {},
      fetchImpl as unknown as typeof fetch,
    );
    expect(result.sent).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
