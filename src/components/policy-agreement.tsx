"use client";

type PolicyAgreementProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
};

export function PolicyAgreement({ checked, onChange, error }: PolicyAgreementProps) {
  return (
    <div className="policy-agreement">
      <label className="policy-agreement-label" htmlFor="policy-accepted">
        <input
          id="policy-accepted"
          name="policyAccepted"
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? "policy-accepted-error" : undefined}
        />
        <span>
          I have read and agree to the{" "}
          <a href="/policy" target="_blank" rel="noopener noreferrer">
            Rental Policy
          </a>
        </span>
      </label>
      {error ? (
        <p className="field-error" id="policy-accepted-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
