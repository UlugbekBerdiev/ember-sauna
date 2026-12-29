import Image from "next/image";
import Link from "next/link";
import { HeroCarousel, type HeroPhoto } from "@/components/hero-carousel";
import { DailyPricing, LOWEST_DAILY_PRICE } from "@/components/daily-pricing";
import { ServiceAreaLinks } from "@/components/service-area-links";
import { Footer, Header } from "@/components/site-shell";
import { JsonLd } from "@/components/json-ld";
import { LOWEST_DAY_RATE, pageMetadata, serviceJsonLd } from "@/lib/seo";
import { DEFAULT_DEPOSIT_PERCENT } from "@/lib/payment-math";
import { FREE_DELIVERY_MILES, INSTAGRAM, SAUNA_CAPACITY, SERVICE_AREA_COPY } from "@/lib/site-contact";

export const metadata = pageMetadata({
  title: "Mobile Sauna Rental in Maryland | Ember Sauna Co.",
  description:
    `Rent a private wood-fired sauna trailer delivered to your home in Damascus, Montgomery County, and nearby Maryland and DMV communities. From ${LOWEST_DAY_RATE} a day, with free delivery within ${FREE_DELIVERY_MILES} miles.`,
  path: "/",
  absoluteTitle: true,
});

const HERO_PHOTOS: HeroPhoto[] = [
  { src: "/images/sauna-hero-full.webp", alt: "Ember's wood-fired sauna on its trailer on a sunny backyard lawn, glass door and cedar interior in view." },
  { src: "/images/interior-benches.webp", alt: "Warm cedar benches inside the sauna." },
  { src: "/images/exterior-pets.webp", alt: "The sauna trailer parked on a lawn with a dog beside it." },
  { src: "/images/interior-heater.webp", alt: "Wood-fired Harvia stove with sauna stones, a bucket and a ladle." },
  { src: "/images/exterior-side.webp", alt: "Side view of the sauna trailer with its ramp and chimney." },
  { src: "/images/interior-corner-light.webp", alt: "Corner benches lit by a warm glow inside the sauna." },
  { src: "/images/hero-clean.webp", alt: "Ember Sauna Co. wood-fired sauna at sunset." },
  // Same photo as the first slide, so the last swipe ends where the carousel began.
  { src: "/images/sauna-hero-full.webp", alt: "Ember's wood-fired sauna on its trailer on a sunny backyard lawn, glass door and cedar interior in view." },
];

export default function Home() {
  return (
    <>
      <Header />
      <JsonLd data={serviceJsonLd("/")} />
      <main className="home">
        <section className="home-hero">
          <div className="home-hero-copy">
            <p className="home-kicker">To your driveway or backyard</p>
            <h1>A wood-fired sauna <em>on wheels.</em></h1>
            <div className="home-hero-price">
              <p className="home-hero-price-label">Daily rental from</p>
              <div className="home-hero-price-row">
                <p className="home-hero-price-amount">
                  <strong>{LOWEST_DAILY_PRICE}</strong> <span>/ day</span>
                </p>
                <p className="home-hero-deposit"><strong>Just {DEFAULT_DEPOSIT_PERCENT}% down</strong><span>No need to pay in full</span></p>
              </div>
              <p className="home-hero-price-save">Save up to 40% when you stay longer</p>
            </div>
            <div className="home-hero-actions">
              <Link className="home-button home-button-green" href="/book">Check dates &amp; book</Link>
              <a className="home-text-link" href="#pricing">See all prices <span aria-hidden="true">↓</span></a>
            </div>
            <p className="home-hero-lead">Delivered to your place and set up, for {SAUNA_CAPACITY.toLowerCase()}. Free delivery up to {FREE_DELIVERY_MILES} miles from Damascus, MD.</p>
            <div className="home-hero-links">
              <ServiceAreaLinks className="home-hero-service-area" />
              <Link className="home-text-link" href="/sauna">Explore the sauna <span aria-hidden="true">↗</span></Link>
              <a className="home-text-link" href={INSTAGRAM.href} rel="noopener noreferrer" target="_blank">
                {INSTAGRAM.handle} <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
          <div className="home-hero-visual">
            <HeroCarousel photos={HERO_PHOTOS} />
          </div>
        </section>

        <DailyPricing />

        <section className="home-intro">
          <div className="home-rule-label">The ritual, rehomed</div>
          <div className="home-intro-copy">
            <h2>Step out of the day.<br />Step into the heat.</h2>
            <div>
              <p>Ember is a private, wood-fired sauna built into a beautifully finished trailer. We bring it to backyards, cabins, retreats, and gatherings across Montgomery County and nearby communities.</p>
              <div className="home-intro-links">
                <Link className="home-text-link dark" href="/sauna">See what’s inside <span aria-hidden="true">↗</span></Link>
                <Link className="home-text-link dark" href="/sauna-rental-montgomery-county">Montgomery County <span aria-hidden="true">↗</span></Link>
                <Link className="home-text-link dark" href="/sauna-rental-events">Sauna for events <span aria-hidden="true">↗</span></Link>
              </div>
            </div>
          </div>
        </section>

        <section className="home-gallery" aria-labelledby="gallery-heading">
          <header className="home-gallery-heading">
            <p className="home-kicker">A closer look</p>
            <h2 id="gallery-heading">Built for the<br /><em>quiet hours.</em></h2>
          </header>
          <figure className="home-gallery-main">
            <Image src="/images/interior-benches.webp" alt="Warm benches and wood-fired stove inside Ember." fill sizes="(max-width: 760px) 100vw, 54vw" />
            <figcaption>Two-tier seating</figcaption>
          </figure>
          <figure className="home-gallery-secondary">
            <Image src="/images/sauna-backyard-ramp.webp" alt="The sauna trailer with its ramp down in a sunny backyard." fill sizes="(max-width: 760px) 58vw, 26vw" />
            <figcaption>Delivered to your setting</figcaption>
          </figure>
          <figure className="home-gallery-detail">
            <Image src="/images/interior-heater.webp" alt="Wood-fired Harvia stove, sauna stones, bucket, and ladle." fill sizes="(max-width: 760px) 38vw, 18vw" />
            <figcaption>Real wood-fired heat</figcaption>
          </figure>
          <figure className="home-gallery-fourth">
            <Image src="/images/interior-window.webp" alt="Curved sauna window beside the upper and lower benches." fill sizes="(max-width: 760px) 100vw, 26vw" />
            <figcaption>Framed by the outdoors</figcaption>
          </figure>
        </section>

        <section className="home-process" aria-labelledby="process-heading">
          <div className="home-process-head">
            <p className="home-kicker">From our door to yours</p>
            <h2 id="process-heading">The road is ours.<br /><em>The pause is yours.</em></h2>
          </div>
          <ol className="home-process-list">
            <li><span>Book</span><p>Choose your dates and arrival window online.</p></li>
            <li><span>We deliver</span><p>We place and prepare Ember at an approved, accessible location.</p></li>
            <li><span>Fire it up</span><p>Settle into deep, dry heat—on your own time and in complete privacy.</p></li>
          </ol>
          <p className="home-service-note"><span aria-hidden="true">●</span> {SERVICE_AREA_COPY}</p>
        </section>

        <section className="home-closing">
          <div className="home-closing-image" aria-hidden="true">
            <Image src="/images/exterior-rear.webp" alt="" fill sizes="100vw" />
          </div>
          <div className="home-closing-copy">
            <p className="home-kicker">Your place. Your people. Your pace.</p>
            <h2>The fire is<br /><em>waiting.</em></h2>
            <p>Bring the ritual home to your backyard and the Maryland communities we serve.</p>
            <Link className="home-button home-button-light" href="/book">Book now</Link>
          </div>
        </section>
      </main>
      <Footer />
      <div className="home-sticky-book">
        <p>From <strong>{LOWEST_DAILY_PRICE}</strong> / day</p>
        <Link className="home-button home-button-green" href="/book">Book</Link>
      </div>
    </>
  );
}
