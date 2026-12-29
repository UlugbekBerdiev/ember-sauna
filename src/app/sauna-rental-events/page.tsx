import Link from "next/link";
import { formatPrice } from "@/components/daily-pricing";
import { FramedPhoto } from "@/components/framed-photo";
import { JsonLd } from "@/components/json-ld";
import { PageFrame } from "@/components/page-frame";
import { calculateRentalPrice } from "@/lib/pricing";
import { breadcrumbJsonLd, pageMetadata, serviceJsonLd } from "@/lib/seo";
import { FREE_DELIVERY_COPY, PUBLIC_PHONE } from "@/lib/site-contact";
import { photoBySrc } from "@/lib/site-photos";

const PATH = "/sauna-rental-events";
const photo = photoBySrc("/images/interior-corner-light.webp");

// A sample Friday–Sunday stay, priced by the same function checkout uses.
const weekend = calculateRentalPrice([new Date(2027, 0, 8), new Date(2027, 0, 9), new Date(2027, 0, 10)]);

export const metadata = pageMetadata({
  title: "Sauna Rental for Parties, Retreats & Events",
  description:
    "Rent a private wood-fired sauna for a birthday, family weekend, retreat, or small gathering in Maryland and the DMV. Delivered, set up, and picked up; up to 6 people at a time.",
  path: PATH,
});

const occasions = [
  ["Birthdays and celebrations", "A backyard sauna gives a birthday or anniversary weekend something to gather around."],
  ["Family weekends and holidays", "Keep it for a long weekend while everyone is in town; multi-day stays cost less per day."],
  ["Retreats and cabin stays", "Bring wood-fired heat to a wellness weekend or a rented property, where the host allows it."],
  ["Small team or client gatherings", "A memorable break for a small group, scheduled around your own check-in time."],
];

const planningTips = [
  {
    title: "Plan in rounds of six",
    body: "Up to six people can use the sauna at a time. For a bigger guest list, set up turns so everyone gets a session.",
  },
  {
    title: "Keep the heat and the drinks apart",
    body: "Our safety rules say no one should use the sauna under the influence of alcohol, cannabis, or other impairing substances. Plan sauna time before the drinks come out.",
  },
  {
    title: "Pick your hours",
    body: "Check in any time from 8:00 AM to 10:00 PM. The default check-in is 5:00 PM; choose the time that fits your event when you book.",
  },
  {
    title: "Brief your guests",
    body: "The person who books shares the safety rules with every guest and keeps children supervised near the steps, heat, and stove.",
  },
  {
    title: "Check the location",
    body: "We need a level, reachable spot. If the event is at a venue or a rented home, confirm with the host that a sauna trailer is allowed.",
  },
];

export default function EventsPage() {
  return (
    <PageFrame
      className="landing-page"
      eyebrow="Parties, retreats & gatherings"
      title="Sauna rental for events"
      intro="Bring a private wood-fired sauna to your celebration. We deliver it, set it up, and pick it up afterward, so you can focus on your guests."
    >
      <JsonLd data={[serviceJsonLd(PATH), breadcrumbJsonLd("Events", PATH)]} />

      <section className="section" aria-labelledby="occasions-heading">
        <div className="container split">
          <FramedPhoto photo={photo} sizes="(max-width: 760px) 100vw, 520px" />
          <div>
            <p className="eyebrow">Good occasions</p>
            <h2 className="title" id="occasions-heading">When a sauna makes the event</h2>
            <p>
              Ember is the same private sauna trailer we rent for any stay, delivered to your address in Maryland,
              D.C., Virginia, or West Virginia. <Link href="/sauna">See inside the sauna</Link>.
            </p>
          </div>
        </div>
        <div className="container feature-grid">
          {occasions.map(([title, text]) => (
            <article className="feature" key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section section-dark" aria-labelledby="planning-heading">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">Planning</p>
            <h2 className="title" id="planning-heading">How to plan a sauna for a group</h2>
          </div>
          <ol className="service-process-list">
            {planningTips.map((tip, index) => (
              <li key={tip.title}>
                <span className="service-process-index">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{tip.title}</h3>
                  <p>{tip.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <p>
            Read the full <Link href="/agreement">customer agreement and safety rules</Link> before your event.
          </p>
        </div>
      </section>

      <section className="section" aria-labelledby="cost-heading">
        <div className="narrow">
          <p className="eyebrow">Cost</p>
          <h2 className="title" id="cost-heading">What a party weekend costs</h2>
          <p>
            Event rentals use the regular daily rates. Example: Friday through Sunday is{" "}
            <strong>{formatPrice(weekend.total)}</strong> after the {Math.round(weekend.discountRate * 100)}% three-day
            discount (regularly {formatPrice(weekend.subtotal)}). {FREE_DELIVERY_COPY}{" "}
            <Link href="/pricing">See all prices</Link>.
          </p>
          <p>
            Planning something larger than a single sauna can handle? <Link href="/contact">Tell us about it</Link> and we
            will help you work out the timing.
          </p>
          <div className="faq-cta">
            <p className="eyebrow">Lock in your date</p>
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
