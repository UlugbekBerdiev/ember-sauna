"use client";

import { FormEvent, useState } from "react";
import { PageFrame } from "@/components/page-frame";
import {
  COMPANY_ADDRESS,
  COMPANY_NAME,
  INSTAGRAM,
  PUBLIC_PHONE,
  SERVICE_AREA_COPY,
} from "@/lib/site-contact";

export default function ContactPage() {
  const [status, setStatus] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    setStatus("Thanks — this local placeholder form is not connected to a messaging service yet.");
  }

  return (
    <PageFrame eyebrow="Questions or special plans?" title="Get in touch" intro="Tell us what you are planning and we will help determine whether Ember is a fit.">
      <section className="section">
        <div className="container contact-grid">
          <form className="form-grid" onSubmit={submit}>
            <div className="field"><label htmlFor="name">Name</label><input className="input" id="name" autoComplete="name" required /></div>
            <div className="field"><label htmlFor="email">Email</label><input className="input" id="email" type="email" autoComplete="email" required /></div>
            <div className="field full"><label htmlFor="phone">Phone (optional)</label><input className="input" id="phone" type="tel" autoComplete="tel" /></div>
            <div className="field full"><label htmlFor="message">How can we help?</label><textarea className="input" id="message" required /></div>
            <button className="button full" type="submit">Send message</button>
            {status && <p className="status" role="status">{status}</p>}
          </form>
          <aside>
            <p className="eyebrow">Ember Sauna Co.</p>
            <h2 className="title">{COMPANY_NAME}</h2>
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