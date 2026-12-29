import { Suspense } from "react";
import { ContactForm } from "@/components/contact-form";
import { InstagramHandleLink } from "@/components/instagram-icon";
import { PageFrame } from "@/components/page-frame";
import { pageMetadata } from "@/lib/seo";
import {
  COMPANY_ADDRESS,
  PUBLIC_PHONE,
  SERVICE_AREA_COPY,
} from "@/lib/site-contact";

export const metadata = pageMetadata({
  title: "Contact",
  description:
    "Call (443) 537-0266 or send a message about renting Ember's wood-fired mobile sauna in Damascus, MD and nearby communities.",
  path: "/contact",
});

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
              <InstagramHandleLink />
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
