import Link from "next/link";
import { FramedPhoto } from "@/components/framed-photo";
import { PageFrame } from "@/components/page-frame";
import { JsonLd } from "@/components/json-ld";
import { faqs } from "@/lib/faq-content";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata } from "@/lib/seo";
import { photoBySrc } from "@/lib/site-photos";

const faqPhoto = photoBySrc("/images/interior-window.webp");

export const metadata = pageMetadata({
  title: "Mobile Sauna Rental FAQ",
  description:
    "Answers about Ember Sauna Co. pricing, delivery, booking times, capacity, events, and how to reach us in Maryland.",
  path: "/faq",
});

export default function FAQPage() {
  return (
    <PageFrame
      eyebrow="Good to know"
      title="Frequently asked"
      intro="Clear answers on pricing, delivery, booking, and what to expect when Ember comes to you."
    >
      <JsonLd data={[faqJsonLd(faqs), breadcrumbJsonLd("FAQ", "/faq")]} />
      <section className="section">
        <div className="narrow">
          <FramedPhoto className="wide" photo={faqPhoto} sizes="(max-width: 760px) 100vw, 760px" />
          <div className="faq-list">
            {faqs.map(({ question, answer }) => (
              <details className="faq-item" key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
          <div className="faq-cta">
            <p className="eyebrow">Still curious?</p>
            <div className="faq-cta-actions">
              <Link className="button button-outline" href="/contact">
                Contact us
              </Link>
              <Link className="button" href="/book">
                Check availability
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}