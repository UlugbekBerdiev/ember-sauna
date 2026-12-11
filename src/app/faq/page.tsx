import type { ReactNode } from "react";
import Link from "next/link";
import { FramedPhoto } from "@/components/framed-photo";
import { PageFrame } from "@/components/page-frame";
import {
  COMPANY_ADDRESS,
  FREE_DELIVERY_COPY,
  INSTAGRAM,
  PUBLIC_PHONE,
  SAUNA_CAPACITY,
} from "@/lib/site-contact";
import { photoBySrc } from "@/lib/site-photos";

const faqPhoto = photoBySrc("/images/interior-window.webp");

export const metadata = {
  title: "FAQ",
  description:
    "Answers about Ember Sauna Co. pricing, delivery, booking times, capacity, and how to reach us in Maryland.",
};

type FaqItem = {
  question: string;
  answer: ReactNode;
};

const faqs: FaqItem[] = [
  {
    question: "Where do you deliver?",
    answer: (
      <>
        {FREE_DELIVERY_COPY} Anyone can{" "}
        <Link href="/book">book online</Link>
        {" "}— enter your delivery address when you check out. Questions? Call{" "}
        <a href={PUBLIC_PHONE.href}>{PUBLIC_PHONE.display}</a>.
      </>
    ),
  },
  {
    question: "How much does a rental cost?",
    answer: (
      <>
        Weekdays (Monday–Thursday) are $350 per day, Friday is $400, and weekends are $450. Multi-day
        stays save automatically: 20% off for 2 days, 30% for 3 days, and 40% for 4 or more. See the{" "}
        <Link href="/pricing">pricing page</Link> for the full breakdown.
      </>
    ),
  },
  {
    question: "How long counts as one rental day?",
    answer: (
      <>
        Rental days follow elapsed time from check-in to check-out: 24 hours or less is billed as one
        day. Check in any time from 8:00 AM to 10:00 PM (default 5:00 PM). Check-out is available from
        7:00 AM to 10:00 PM on your final day. One-day stays default to checkout two hours before your
        check-in time the next day and cannot check out later than that window. Multi-day stays default
        to one hour before check-in on the last day — you can adjust within the allowed window when you
        book.
      </>
    ),
  },
  {
    question: "Can I rent for more than one day?",
    answer: (
      <>
        Yes. Choose consecutive dates on the booking calendar and your multi-day discount applies
        automatically to the combined daily-rate total.
      </>
    ),
  },
  {
    question: "How many people can use the sauna?",
    answer: (
      <>
        {SAUNA_CAPACITY}. For larger gatherings,{" "}
        <Link href="/contact">contact us</Link> — we are happy to help you plan.
      </>
    ),
  },
  {
    question: "What is included in the rental?",
    answer: (
      <>
        Your daily rental includes the mobile sauna trailer, delivery to an approved site, and setup so
        you can step into dry, wood-fired heat on your schedule. Fuel and operation details are covered
        at handoff.
      </>
    ),
  },
  {
    question: "How do I book and pay?",
    answer: (
      <>
        Start on the <Link href="/book">booking page</Link>: choose dates and check-in/check-out
        times, then enter delivery and contact details. Pay securely by card through Stripe. You can
        apply a promo code at checkout; if a code does not cover the full balance, the remainder is
        charged to your card.
      </>
    ),
  },
  {
    question: "What about cancellations or changes?",
    answer: (
      <>
        For rescheduling or cancellation details, call{" "}
        <a href={PUBLIC_PHONE.href}>{PUBLIC_PHONE.display}</a> or{" "}
        <Link href="/contact">reach out through contact</Link> before your rental date.
      </>
    ),
  },
  {
    question: "How do I reach Ember Sauna Co.?",
    answer: (
      <>
        {COMPANY_ADDRESS.formatted}
        <br />
        <a href={PUBLIC_PHONE.href}>{PUBLIC_PHONE.display}</a>
        <br />
        <a href={INSTAGRAM.href} rel="noopener noreferrer" target="_blank">
          {INSTAGRAM.handle}
        </a>{" "}
        on Instagram
      </>
    ),
  },
];

export default function FAQPage() {
  return (
    <PageFrame
      eyebrow="Good to know"
      title="Frequently asked"
      intro="Clear answers on pricing, delivery, booking, and what to expect when Ember comes to you."
    >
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