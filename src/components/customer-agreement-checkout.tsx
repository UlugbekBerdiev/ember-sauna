"use client";

import { useEffect, useId, useRef } from "react";
import {
  AGREEMENT_CHECKBOX_LABEL,
  AGREEMENT_FULL_TITLE,
} from "@/lib/customer-agreement";
import { AgreementDocument } from "@/components/agreement-document";

type CustomerAgreementCheckoutProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
};

export function CustomerAgreementCheckout({
  checked,
  onChange,
  error,
}: CustomerAgreementCheckoutProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const checkboxId = useId();
  const errorId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    function onClose() {
      // Return focus to the review button when the modal closes.
      document.getElementById("review-customer-agreement")?.focus();
    }
    dialog.addEventListener("close", onClose);
    return () => dialog.removeEventListener("close", onClose);
  }, []);

  function openAgreement() {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
      return;
    }
    dialog.setAttribute("open", "");
  }

  function closeAgreement() {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.close === "function") {
      dialog.close();
      return;
    }
    dialog.removeAttribute("open");
  }

  return (
    <section className="customer-agreement-checkout" aria-labelledby={titleId}>
      <p className="eyebrow">Before payment</p>
      <h2 id={titleId} className="customer-agreement-heading">
        Customer Agreement &amp; Safety Waiver
      </h2>
      <p className="customer-agreement-copy">
        Before completing your reservation, please review and accept our Customer Agreement,
        Safety Rules &amp; Liability Waiver. This agreement explains important safety requirements
        and your responsibilities when using our mobile sauna.
      </p>
      <div className="customer-agreement-actions">
        <button
          id="review-customer-agreement"
          className="button button-outline"
          type="button"
          onClick={openAgreement}
        >
          Review Customer Agreement
        </button>
        <a className="link-arrow" href="/agreement" target="_blank" rel="noopener noreferrer">
          Open full page ↗
        </a>
      </div>

      <label className="policy-agreement-label" htmlFor={checkboxId}>
        <input
          id={checkboxId}
          name="agreementAccepted"
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
        />
        <span>{AGREEMENT_CHECKBOX_LABEL}</span>
      </label>
      {error ? (
        <p className="field-error" id={errorId} role="alert">
          {error}
        </p>
      ) : null}

      <dialog ref={dialogRef} className="agreement-dialog" aria-labelledby="agreement-dialog-title">
        <div className="agreement-dialog-shell">
          <div className="agreement-dialog-bar">
            <h3 id="agreement-dialog-title">{AGREEMENT_FULL_TITLE}</h3>
            <button className="button button-outline button-small" type="button" onClick={closeAgreement}>
              Close
            </button>
          </div>
          <div className="agreement-dialog-body">
            <AgreementDocument compact />
          </div>
          <div className="agreement-dialog-bar">
            <p className="placeholder-note">Close returns you to checkout so you can accept and pay.</p>
            <button className="button button-small" type="button" onClick={closeAgreement}>
              Close
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
