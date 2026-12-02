import Link from "next/link";
import { SPECIAL_PACKAGE_REQUEST_CTAS } from "@/lib/special-packages";

type Props = {
  /** Optional heading shown above the CTA row. */
  heading?: string;
};

/**
 * Request-only CTAs for special packages (call / text / email via Contact).
 * No online checkout or booking calendar links.
 */
export function SpecialPackageRequestCtas({ heading }: Props) {
  const { call, text, email } = SPECIAL_PACKAGE_REQUEST_CTAS;

  return (
    <div className="package-request">
      {heading ? <p className="package-request-heading">{heading}</p> : null}
      <div className="package-request-actions">
        <a className="button button-call button-small" href={call.href}>
          {call.label}
        </a>
        <a className="button button-outline button-small" href={text.href}>
          {text.label}
        </a>
        <Link className="button button-outline button-small" href={email.href}>
          {email.label}
        </Link>
      </div>
    </div>
  );
}
