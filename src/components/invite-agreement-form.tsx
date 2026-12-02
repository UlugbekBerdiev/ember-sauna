"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AGREEMENT_CHECKBOX_LABEL,
  AGREEMENT_REQUIRED_MESSAGE,
} from "@/lib/customer-agreement";

export function InviteAgreementForm({ token }: { token: string }) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit() {
    if (!checked) {
      setError(AGREEMENT_REQUIRED_MESSAGE);
      return;
    }
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/agreement/accept", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, agreementAccepted: true }),
      });
      const result = await response.json().catch(() => ({})) as { message?: string };
      if (!response.ok) {
        throw new Error(result.message || "The agreement could not be saved.");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The agreement could not be saved.");
      setPending(false);
    }
  }

  return (
    <div className="customer-agreement-checkout">
      <p className="customer-agreement-copy">
        Review the agreement below, then accept to attach it to your booking. Your rental is not
        ready for use until both payment and this acceptance are recorded.
      </p>
      <label className="policy-agreement-label" htmlFor="invite-agreement-accepted">
        <input
          id="invite-agreement-accepted"
          type="checkbox"
          checked={checked}
          onChange={(event) => {
            setChecked(event.target.checked);
            if (event.target.checked) setError("");
          }}
        />
        <span>{AGREEMENT_CHECKBOX_LABEL}</span>
      </label>
      {error ? <p className="field-error" role="alert">{error}</p> : null}
      <button
        className="button"
        type="button"
        disabled={pending || !checked}
        onClick={submit}
      >
        {pending ? "Saving acceptance" : "Accept agreement"}
      </button>
    </div>
  );
}
