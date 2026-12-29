import Link from "next/link";
import { AgreementDocument } from "@/components/agreement-document";
import { PageFrame } from "@/components/page-frame";
import {
  AGREEMENT_FULL_TITLE,
  AGREEMENT_VERSION,
} from "@/lib/customer-agreement";
import { PUBLIC_PHONE } from "@/lib/site-contact";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Customer Agreement",
  description:
    "Mobile Sauna Rental Customer Agreement, Safety Rules & Liability Waiver for Ember Sauna Co.",
  path: "/agreement",
});

export default function AgreementPage() {
  return (
    <PageFrame
      eyebrow={`Version ${AGREEMENT_VERSION}`}
      title="Customer agreement"
      intro={AGREEMENT_FULL_TITLE}
    >
      <section className="section">
        <div className="narrow">
          <AgreementDocument />
          <div className="faq-cta">
            <p className="eyebrow">Questions?</p>
            <p>
              Call <a href={PUBLIC_PHONE.href}>{PUBLIC_PHONE.display}</a> before you book if anything
              is unclear.
            </p>
            <div className="faq-cta-actions">
              <Link className="button" href="/book">
                Check availability
              </Link>
              <Link className="button button-outline" href="/contact">
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
