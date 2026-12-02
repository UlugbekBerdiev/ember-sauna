import { Suspense } from "react";
import { ContactForm } from "@/components/contact-form";
import { PageFrame } from "@/components/page-frame";
import {
  COMPANY_ADDRESS,
  INSTAGRAM,
  PUBLIC_PHONE,
  SERVICE_AREA_COPY,
} from "@/lib/site-contact";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <PageFrame eyebrow="Questions or special plans?" title="Get in touch" intro="Tell us what you are planning and we will help determine whether Ember is a fit.">
      <section className="section">
        <div className="container contact-grid">
          <Suspense fallback={<div className="form-grid" aria-hidden="true" />}>
            <ContactForm />
          </Suspense>
          <aside>
            <p className="eyebrow">Ember Sauna Co.</p>
            <address style={{ fontStyle: "normal" }}>
              {COMPANY_ADDRESS.line}
              <br />
              {COMPANY_ADDRESS.city}, {COMPANY_ADDRESS.state} {COMPANY_ADDRESS.zip}
            </address>
            <p>
              <a href={PUBLIC_PHONE.href}>{PUBLIC_PHONE.display}</a>
            </p>
            <p>
              <a href={INSTAGRAM.href} rel="noopener noreferrer" target="_blank">
                {INSTAGRAM.handle}
              </a>
            </p>
            <hr className="gold-rule" />
            <p className="eyebrow">Service area</p>
            <p>{SERVICE_AREA_COPY}</p>
          </aside>
        </div>
      </section>
    </PageFrame>
  );
}
