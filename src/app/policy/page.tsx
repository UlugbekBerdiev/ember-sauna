import Link from "next/link";
import { PageFrame } from "@/components/page-frame";
import {
  PUBLIC_PHONE,
  SAUNA_CAPACITY,
  SERVICE_AREA_COPY,
} from "@/lib/site-contact";

export const metadata = {
  title: "Rental Policy",
  description:
    "Ember Sauna Co. mobile sauna rental policy covering delivery, capacity, guest responsibilities, cancellations, weather, and damage.",
};

const sections = [
  {
    title: "Delivery and setup",
    body: (
      <>
        {SERVICE_AREA_COPY} We deliver and set up the mobile sauna during an agreed window on your
        check-in day. Please keep the delivery path clear and make sure someone 18 or older is on site
        to meet our team, confirm placement, and receive a brief handoff. Exact arrival times can vary
        with traffic and the day&apos;s route.
      </>
    ),
  },
  {
    title: "Guest capacity",
    body: (
      <>
        The sauna is rated for {SAUNA_CAPACITY.toLowerCase()} at a time. Do not exceed capacity. For
        larger groups or events, <Link href="/contact">contact us</Link> before booking so we can help
        you plan.
      </>
    ),
  },
  {
    title: "Your responsibilities",
    body: (
      <>
        You are responsible for providing a suitable, level parking or placement area that our trailer
        can reach safely. Follow the operating guidance given at handoff, keep the unit and immediate
        area reasonably clean, and return equipment in the condition it was provided (normal wear
        excepted). Supervise guests, especially around heat, water, and entry steps. Ember Sauna Co. is
        not responsible for personal belongings left on or near the unit.
      </>
    ),
  },
  {
    title: "Cancellations and refunds",
    body: (
      <>
        Please call{" "}
        <a href={PUBLIC_PHONE.href}>{PUBLIC_PHONE.display}</a> as soon as your plans change. As a
        default: cancellations made 48 hours or more before your scheduled check-in may be refunded in
        full (minus any non-refundable third-party fees if they apply later). Cancellations inside 48
        hours are generally non-refundable, though we will try to reschedule when the calendar allows.
        No-shows are charged in full. Promo codes and complimentary bookings follow the same timing
        rules unless we confirm something different in writing.
      </>
    ),
  },
  {
    title: "Weather",
    body: (
      <>
        Mobile sauna sessions often continue in light rain or cold weather. If conditions are unsafe for
        delivery, setup, or operation (severe storms, ice, flooding, or similar), we may reschedule or
        cancel. When we cancel for safety, you may choose a new date or a refund of amounts paid for
        the affected rental period.
      </>
    ),
  },
  {
    title: "Damage and deposit",
    body: (
      <>
        You are responsible for damage beyond normal use, including burns to surrounding property,
        misuse of the stove or water system, missing accessories, or trailer damage caused during your
        rental. If a refundable damage deposit is collected for your booking, it will be listed clearly
        before payment and returned after a post-rental check when no chargeable damage is found.
        Repair or replacement costs may be charged to the payment method on file when needed.
      </>
    ),
  },
  {
    title: "Contact",
    body: (
      <>
        Ember Sauna Co.
        <br />
        <a href={PUBLIC_PHONE.href}>{PUBLIC_PHONE.display}</a>
        <br />
        <a href="https://www.mobilesaunarent.com" rel="noopener noreferrer" target="_blank">
          mobilesaunarent.com
        </a>
        <br />
        Questions before or during your rental? Call us or use the{" "}
        <Link href="/contact">contact form</Link>.
      </>
    ),
  },
];

export default function PolicyPage() {
  return (
    <PageFrame
      eyebrow="Before you book"
      title="Rental policy"
      intro="Clear expectations for delivery, use, cancellations, weather, and care of the Ember mobile sauna."
    >
      <section className="section">
        <div className="narrow policy-doc">
          <p className="placeholder-note">
            This policy applies to online bookings and can be updated as our service details change.
            Agreeing at checkout means you accept the version posted at the time you pay.
          </p>
          {sections.map(({ title, body }) => (
            <article className="policy-section" key={title}>
              <h2>{title}</h2>
              <p>{body}</p>
            </article>
          ))}
          <div className="faq-cta">
            <p className="eyebrow">Ready when you are</p>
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
