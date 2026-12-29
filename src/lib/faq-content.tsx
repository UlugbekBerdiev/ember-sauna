import type { ReactNode } from "react";
import Link from "next/link";
import { DEFAULT_DEPOSIT_PERCENT } from "@/lib/payment-math";
import {
  COMPANY_ADDRESS,
  FREE_DELIVERY_COPY,
  INSTAGRAM,
  PUBLIC_PHONE,
  SAUNA_CAPACITY,
} from "@/lib/site-contact";

export type FaqItem = {
  question: string;
  /** What the FAQ page shows, with links. */
  answer: ReactNode;
  /** The same answer as plain text, for structured data and llms.txt. Keep both in step. */
  text: string;
};

export const faqs: FaqItem[] = [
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
    text: `${FREE_DELIVERY_COPY} Anyone can book online — enter your delivery address when you check out. Questions? Call ${PUBLIC_PHONE.display}.`,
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
    text: "Weekdays (Monday–Thursday) are $350 per day, Friday is $400, and weekends are $450. Multi-day stays save automatically: 20% off for 2 days, 30% for 3 days, and 40% for 4 or more.",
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
    text: "Rental days follow elapsed time from check-in to check-out: 24 hours or less is billed as one day. Check in any time from 8:00 AM to 10:00 PM (default 5:00 PM). Check-out is available from 7:00 AM to 10:00 PM on your final day. One-day stays default to checkout two hours before your check-in time the next day and cannot check out later than that window. Multi-day stays default to one hour before check-in on the last day — you can adjust within the allowed window when you book.",
  },
  {
    question: "Can I rent for more than one day?",
    answer: (
      <>
        Yes. Choose consecutive dates on the booking calendar and your multi-day discount applies
        automatically to the combined daily-rate total.
      </>
    ),
    text: "Yes. Choose consecutive dates on the booking calendar and your multi-day discount applies automatically to the combined daily-rate total.",
  },
  {
    question: "How many people can use the sauna?",
    answer: (
      <>
        {SAUNA_CAPACITY}. For larger gatherings,{" "}
        <Link href="/contact">contact us</Link> — we are happy to help you plan.
      </>
    ),
    text: `${SAUNA_CAPACITY}. For larger gatherings, contact us — we are happy to help you plan.`,
  },
  {
    question: "Can I rent the sauna for a party or event?",
    answer: (
      <>
        Yes. Ember is delivered to your address like any rental, and up to six people can use it at a
        time, so larger groups take turns. Weekend stays get the multi-day discount. See{" "}
        <Link href="/sauna-rental-events">sauna rental for events</Link> for planning tips.
      </>
    ),
    text: "Yes. Ember is delivered to your address like any rental, and up to six people can use it at a time, so larger groups take turns. Weekend stays get the multi-day discount.",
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
    text: "Your daily rental includes the mobile sauna trailer, delivery to an approved site, and setup so you can step into dry, wood-fired heat on your schedule. Fuel and operation details are covered at handoff.",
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
    text: `Start on the booking page: choose dates and check-in/check-out times, then enter delivery and contact details. Pay securely by card through Stripe; a ${DEFAULT_DEPOSIT_PERCENT}% deposit reserves your date. You can apply a promo code at checkout.`,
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
    text: `For rescheduling or cancellation details, call ${PUBLIC_PHONE.display} or reach out through the contact page before your rental date.`,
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
    text: `${COMPANY_ADDRESS.formatted}. Phone ${PUBLIC_PHONE.display}. Instagram ${INSTAGRAM.handle}.`,
  },
];
