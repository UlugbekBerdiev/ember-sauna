import Link from "next/link";
import { PageFrame } from "@/components/page-frame";
import { ServiceAreaMap } from "@/components/service-area-map";
import { ServiceAreaRegions } from "@/components/service-area-regions";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import {
  FREE_DELIVERY_COPY,
  FREE_DELIVERY_MILES,
  OVER_RADIUS_FEE_PER_MILE_USD,
  PUBLIC_PHONE,
  SERVICE_AREA_HUB,
  SERVICE_AREA_STATES,
  SERVED_COMMUNITIES_COPY,
} from "@/lib/site-contact";

export const metadata = pageMetadata({
  title: "Mobile Sauna Rental Service Area: MD, DC, VA & WV",
  description:
    `Ember Sauna Co. delivers across ${SERVICE_AREA_STATES}. Free delivery up to ${FREE_DELIVERY_MILES} miles from Damascus, MD; $${OVER_RADIUS_FEE_PER_MILE_USD} per mile one-way beyond that.`,
  path: "/service-area",
});

const deliverySteps = [
  {
    title: "Book",
    body: "Choose your dates and check-in / check-out window online. Enter the delivery address at checkout—anyone in our service regions can book.",
  },
  {
    title: "Delivery",
    body: `We bring Ember to an approved, accessible spot. ${FREE_DELIVERY_COPY}`,
  },
  {
    title: "Check-in",
    body: "On your start day, settle in during your booked window (any time from 8:00 AM–10:00 PM). Fire the stove and enjoy private heat at your own pace.",
  },
  {
    title: "Check-out",
    body: "Leave Ember ready for pickup by your check-out time. We collect the trailer so you can close the ritual without the logistics.",
  },
];

export default function ServiceAreaPage() {
  return (
    <PageFrame
      className="service-area-page"
      eyebrow="Where we go"
      title="Service area"
      intro={`Wood-fired mobile sauna delivery across ${SERVICE_AREA_STATES}. Hub in ${SERVICE_AREA_HUB.label}—free within ${FREE_DELIVERY_MILES} miles, then $${OVER_RADIUS_FEE_PER_MILE_USD} per mile one-way.`}
    >
      <JsonLd data={breadcrumbJsonLd("Service area", "/service-area")} />
      <section className="section section-dark" aria-labelledby="regions-heading">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">MD · VA · WV · DC</p>
            <h2 className="title" id="regions-heading">Regions we serve</h2>
            <p className="lead">
              No ZIP allowlist—book with your address. Delivery is free within {FREE_DELIVERY_MILES} miles of
              Damascus; beyond that, a ${OVER_RADIUS_FEE_PER_MILE_USD} per mile one-way fee applies.
            </p>
          </div>
          <ServiceAreaRegions />
        </div>
      </section>

      <section className="section" aria-labelledby="map-heading">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">Coverage map</p>
            <h2 className="title" id="map-heading">Damascus hub</h2>
            <p className="lead">
              Centered on {SERVICE_AREA_HUB.label}. Free delivery within about {FREE_DELIVERY_MILES} miles of
              our yard; farther deliveries add a ${OVER_RADIUS_FEE_PER_MILE_USD} per mile one-way fee.
            </p>
          </div>
          <ServiceAreaMap />
          <p className="service-area-hub-meta">
            Communities we deliver to include {SERVED_COMMUNITIES_COPY}, plus surrounding Maryland and DMV
            neighborhoods. See{" "}
            <Link href="/sauna-rental-montgomery-county">sauna rental in Montgomery County</Link> for local
            details, or{" "}
            <Link href="/sauna-rental-events">sauna rental for events</Link> if you are planning a gathering.
          </p>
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
    </PageFrame>
  );
}
