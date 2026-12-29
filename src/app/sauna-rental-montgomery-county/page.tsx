import Link from "next/link";
import { FramedPhoto } from "@/components/framed-photo";
import { JsonLd } from "@/components/json-ld";
import { PageFrame } from "@/components/page-frame";
import { DEFAULT_DEPOSIT_PERCENT } from "@/lib/payment-math";
import { breadcrumbJsonLd, HIGHEST_DAY_RATE, LOWEST_DAY_RATE, MAX_MULTI_DAY_DISCOUNT, pageMetadata, serviceJsonLd } from "@/lib/seo";
import {
  FREE_DELIVERY_COPY,
  FREE_DELIVERY_MILES,
  MONTGOMERY_COUNTY_COMMUNITIES,
  PUBLIC_PHONE,
  SAUNA_CAPACITY,
} from "@/lib/site-contact";
import { photoBySrc } from "@/lib/site-photos";

const PATH = "/sauna-rental-montgomery-county";
const photo = photoBySrc("/images/exterior-front.webp");

export const metadata = pageMetadata({
  title: "Sauna Rental in Montgomery County, MD",
  description:
    `Mobile wood-fired sauna rental delivered across Montgomery County, MD: Damascus, Germantown, Clarksburg, Gaithersburg, Rockville, Bethesda, and Silver Spring. Free delivery within ${FREE_DELIVERY_MILES} miles of Damascus.`,
  path: PATH,
});

const readyChecklist = [
  ["A level, reachable spot", "Driveways and level backyards work well. The trailer needs a level placement area we can reach."],
  ["A clear path around it", "Keep a clear path away from the unit, and keep towels, clothing, and anything flammable away from the stove and chimney."],
  ["Permission for the address", "If you rent your home or live in a community with rules for driveways and yards, check that a trailer can be parked there."],
];

const localQuestions = [
  {
    question: "Do you deliver to Rockville, Bethesda, and Silver Spring?",
    answer: `Yes. We deliver from Damascus across Montgomery County. ${FREE_DELIVERY_COPY} The fee, if any, depends on your delivery address.`,
  },
  {
    question: "How far ahead should I book?",
    answer: "The booking calendar shows which dates are open. Book online as soon as you know your dates; a date is held once your deposit goes through.",
  },
  {
    question: "Can I keep the sauna for a whole weekend?",
    answer: `Yes. Pick consecutive dates and the multi-day discount applies automatically, up to ${MAX_MULTI_DAY_DISCOUNT} off for 4 or more days.`,
  },
];

export default function MontgomeryCountyPage() {
  return (
    <PageFrame
      className="landing-page"
      eyebrow="Montgomery County, Maryland"
      title="Sauna rental in Montgomery County"
      intro={`Based in Damascus, we deliver a private wood-fired sauna trailer to driveways and backyards across Montgomery County, set it up, and pick it up when you are done.`}
    >
      <JsonLd data={[serviceJsonLd(PATH), breadcrumbJsonLd("Montgomery County", PATH)]} />

      <section className="section" aria-labelledby="local-heading">
        <div className="container split">
          <FramedPhoto photo={photo} sizes="(max-width: 760px) 100vw, 520px" />
          <div>
            <p className="eyebrow">Local, from Damascus</p>
            <h2 className="title" id="local-heading">Communities we deliver to</h2>
            <p>
              Our sauna lives in Damascus, in upper Montgomery County, so the county is our home turf. We
              deliver to {MONTGOMERY_COUNTY_COMMUNITIES.slice(0, -1).join(", ")}, and{" "}
              {MONTGOMERY_COUNTY_COMMUNITIES.at(-1)}.
            </p>
            <p>
              {FREE_DELIVERY_COPY} Outside the county, we also deliver to Frederick and across{" "}
              <Link href="/service-area">Maryland, D.C., Virginia, and West Virginia</Link>.
            </p>
          </div>
        </div>
      </section>

      <section className="section section-dark" aria-labelledby="what-heading">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">What you rent</p>
            <h2 className="title" id="what-heading">A real wood-fired sauna at your house</h2>
            <p className="lead">
              Ember is a finished sauna built into a trailer, with a Harvia wood stove, glass doors, and two-tier
              benches for {SAUNA_CAPACITY.toLowerCase()}. <Link href="/sauna">See photos of the sauna</Link>.
            </p>
          </div>
          <ol className="service-process-list">
            <li>
              <span className="service-process-index">01</span>
              <div><h3>Book online</h3><p>Pick your dates and check-in time, any time from 8:00 AM to 10:00 PM, and enter your address.</p></div>
            </li>
            <li>
              <span className="service-process-index">02</span>
              <div><h3>We deliver and set up</h3><p>We tow the sauna to your address, place it, and walk you through the stove at handoff.</p></div>
            </li>
            <li>
              <span className="service-process-index">03</span>
              <div><h3>Enjoy, then we pick up</h3><p>Use it on your own schedule. Leave it ready by your check-out time and we collect it.</p></div>
            </li>
          </ol>
        </div>
      </section>

      <section className="section" aria-labelledby="ready-heading">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">Before we arrive</p>
            <h2 className="title" id="ready-heading">What to have ready</h2>
          </div>
          <div className="feature-grid">
            {readyChecklist.map(([title, text]) => (
              <article className="feature" key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-dark" aria-labelledby="price-heading">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">Pricing</p>
            <h2 className="title" id="price-heading">The same simple daily rate</h2>
            <p className="lead">
              {LOWEST_DAY_RATE}–{HIGHEST_DAY_RATE} per day depending on the day of the week, with up to{" "}
              {MAX_MULTI_DAY_DISCOUNT} off longer stays. A {DEFAULT_DEPOSIT_PERCENT}% deposit reserves your date and the
              balance is due after delivery. <Link href="/pricing">See every rate</Link>.
            </p>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="local-faq-heading">
        <div className="narrow">
          <h2 className="title" id="local-faq-heading">Montgomery County questions</h2>
          <div className="faq-list">
            {localQuestions.map(({ question, answer }) => (
              <details className="faq-item" key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
          <p>More answers on the <Link href="/faq">FAQ page</Link>.</p>
          <div className="faq-cta">
            <p className="eyebrow">Ready for the heat?</p>
            <div className="faq-cta-actions">
              <a className="button button-outline" href={PUBLIC_PHONE.href}>Call {PUBLIC_PHONE.display}</a>
              <Link className="button" href="/book">Check dates &amp; book</Link>
            </div>
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
