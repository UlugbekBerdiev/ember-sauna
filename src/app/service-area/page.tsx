import Link from "next/link";
import { PageFrame } from "@/components/page-frame";
import { ServiceAreaLinks } from "@/components/service-area-links";
import { ServiceAreaMap } from "@/components/service-area-map";
import { ServiceAreaRegions } from "@/components/service-area-regions";
import { SpecialPackageRequestCtas } from "@/components/special-package-request-ctas";
import {
  COMPANY_ADDRESS,
  FREE_DELIVERY_COPY,
  FREE_DELIVERY_MILES,
  PUBLIC_PHONE,
  SERVICE_AREA_HUB,
  SERVICE_AREA_STATES,
} from "@/lib/site-contact";
import { SPECIAL_PACKAGES } from "@/lib/special-packages";

export const metadata = {
  title: "Service area",
  description:
    `Ember Sauna Co. delivers across ${SERVICE_AREA_STATES}. Free delivery up to ${FREE_DELIVERY_MILES} miles from Damascus, MD.`,
};

const deliverySteps = [
  {
    title: "Book",
    body: "Choose your dates and check-in / check-out window online. Enter the delivery address at checkout—anyone in our service regions can book.",
  },
  {
    title: "Delivery",
    body: `We bring Ember to an approved, accessible spot. ${FREE_DELIVERY_COPY} Outside that radius, contact us to arrange the trip.`,
  },
  {
    title: "Check-in",
    body: "On your start day, settle in during your booked window (hourly from 8:00 AM–10:00 PM). Fire the stove and enjoy private heat at your own pace.",
  },
  {
    title: "Check-out",
    body: "Leave Ember ready for pickup by your check-out time. We collect the trailer so you can close the ritual without the logistics.",
  },
];

const selfPickupSteps = [
  {
    title: "Call or request",
    body: "Self-pickup is request-only—not available through automatic online checkout. Call, text, or email with your preferred dates and duration.",
  },
  {
    title: "We verify & reserve",
    body: "We confirm towing capacity, hitch, trailer connection, license, and insurance, then send an invoice. Your reservation is confirmed once payment is received and the booking is on our calendar.",
  },
  {
    title: "Pickup at Damascus",
    body: `Collect the trailer at ${COMPANY_ADDRESS.formatted} at the agreed time. We walk through hookup and safe towing before you leave.`,
  },
  {
    title: "Return",
    body: "Bring Ember back on schedule, ready for the next guest. Questions during the rental? Call us anytime.",
  },
];

const selfPickup = SPECIAL_PACKAGES.find((pkg) => pkg.id === "self-pickup");

export default function ServiceAreaPage() {
  return (
    <PageFrame
      className="service-area-page"
      eyebrow="Where we go"
      title="Service area"
      intro={`Wood-fired mobile sauna delivery across ${SERVICE_AREA_STATES}. Hub in ${SERVICE_AREA_HUB.label}—free delivery within ${FREE_DELIVERY_MILES} miles.`}
    >
      <section className="section service-area-jump" aria-label="Jump to a region">
        <div className="container">
          <ServiceAreaLinks />
          <p className="service-area-jump-note">
            Select a region to jump to its details, or explore the full map and process below.
          </p>
        </div>
      </section>

      <section className="section section-dark" aria-labelledby="regions-heading">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">MD · VA · WV · DC</p>
            <h2 className="title" id="regions-heading">Regions we serve</h2>
            <p className="lead">
              No ZIP allowlist—book with your address. Free delivery applies inside the Damascus radius;
              farther trips can be planned with us.
            </p>
          </div>
          <ServiceAreaRegions />
        </div>
      </section>

      <section className="section" aria-labelledby="map-heading">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">Free delivery radius</p>
            <h2 className="title" id="map-heading">Damascus hub</h2>
            <p className="lead">
              Centered on {SERVICE_AREA_HUB.label}. The green circle marks about {FREE_DELIVERY_MILES} miles
              of free delivery from our yard.
            </p>
          </div>
          <ServiceAreaMap />
          <p className="service-area-hub-meta">
            BekaSolutions LLC · {SERVICE_AREA_HUB.address} ·{" "}
            <a href={PUBLIC_PHONE.href}>{PUBLIC_PHONE.display}</a>
          </p>
        </div>
      </section>

      <section className="section section-dark" aria-labelledby="process-heading" id="process">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">Delivered rental</p>
            <h2 className="title" id="process-heading">The full process</h2>
            <p className="lead">From booking to check-out—we handle the road so you keep the pause.</p>
          </div>
          <ol className="service-process-list">
            {deliverySteps.map((step, index) => (
              <li key={step.title}>
                <span className="service-process-index">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link className="button" href="/book">Book delivery</Link>
        </div>
      </section>

      <section className="section" aria-labelledby="self-pickup-heading" id="self-pickup">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">Optional path</p>
            <h2 className="title" id="self-pickup-heading">Self-pickup</h2>
            <p className="lead">
              {selfPickup?.blurb ?? "Pick up the trailer yourself when delivery is not the right fit."}{" "}
              {selfPickup?.prominentNote}
            </p>
          </div>
          <ol className="service-process-list service-process-list-light">
            {selfPickupSteps.map((step, index) => (
              <li key={step.title}>
                <span className="service-process-index">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <SpecialPackageRequestCtas />
          <p className="service-area-pickup-link">
            See rates on the{" "}
            <Link href="/pricing#self-pickup">Pricing · Self-Pickup</Link> section.
          </p>
        </div>
      </section>
    </PageFrame>
  );
}
