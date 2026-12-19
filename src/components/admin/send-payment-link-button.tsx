"use client";

import { useState, useTransition } from "react";
import { formatCurrency } from "@/lib/pricing";

export type SendBalanceLinkResult = {
  url: string;
  amountCents: number;
  emailSent: boolean;
  smsSent: boolean;
  customerEmail: string;
  customerPhone: string;
};

/**
 * Client UI only — receive the server action as a prop from a Server Component.
 * Do not import `@/app/admin/.../payment-actions` here: that module pulls
 * `server-only` deps (ledger/stripe) and can take down the booking detail page.
 */
export function SendPaymentLinkButton({
  sendAction,
}: {
  sendAction: () => Promise<SendBalanceLinkResult>;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SendBalanceLinkResult | null>(null);
  const [copied, setCopied] = useState(false);

  function onSend() {
    setError(null);
    setCopied(false);
    startTransition(async () => {
      try {
        const next = await sendAction();
        setResult(next);
      } catch (err) {
        setResult(null);
        setError(err instanceof Error ? err.message : "Could not create the payment link.");
      }
    });
  }

  async function onCopy() {
    if (!result?.url) return;
    try {
      await navigator.clipboard.writeText(result.url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="admin-send-link" data-testid="admin-send-payment-link-controls">
      <button
        className="button"
        type="button"
        disabled={pending}
        onClick={onSend}
        data-testid="admin-send-payment-link-button"
        aria-label="Send Payment Link for remaining balance"
      >
        {pending ? "Creating link…" : "Send Payment Link"}
      </button>
      {error && <p className="admin-danger placeholder-note">{error}</p>}
      {result && (
        <div className="placeholder-note" style={{ marginTop: "0.75rem" }}>
          <p>
            Balance link ready for {formatCurrency(result.amountCents)}.
            {result.emailSent
              ? ` Email sent to ${result.customerEmail}.`
              : ` Email not sent (check RESEND_API_KEY / RESEND_FROM_EMAIL) — copy the link for ${result.customerEmail}.`}
            {result.smsSent
              ? ` SMS sent to ${result.customerPhone}.`
              : ` SMS not sent (Twilio env optional) — you can text ${result.customerPhone} manually.`}
          </p>
          <p style={{ wordBreak: "break-all" }}>
            <a href={result.url} target="_blank" rel="noreferrer">
              {result.url}
            </a>
          </p>
          <button className="button button-outline" type="button" onClick={onCopy}>
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      )}
    </div>
  );
}
