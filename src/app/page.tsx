import Image from "next/image";
import Link from "next/link";
import { Footer, Header } from "@/components/site-shell";
import { INSTAGRAM, SAUNA_CAPACITY, SERVICE_AREA_COPY } from "@/lib/site-contact";

export default function Home() {
  return (
    <>
      <Header />
      <main className="home">
        <section className="home-hero">
          <div className="home-hero-copy">
            <p className="home-kicker">Wood-fired mobile sauna · Maryland</p>
            <h1>Private heat.<br /><em>Open air.</em></h1>
            <p className="home-hero-lead">A mobile sauna delivered to your place—ready for an unhurried ritual under the open sky.</p>
            <div className="home-hero-actions">
              <Link className="home-button home-button-light" href="/book">Book your sauna</Link>
              <Link className="home-text-link" href="/sauna">Explore the experience <span aria-hidden="true">↗</span></Link>
              <a className="home-text-link dark" href={INSTAGRAM.href} rel="noopener noreferrer" target="_blank">
                {INSTAGRAM.handle} <span aria-hidden="true">↗</span>
              </a>
            </div>
            <div className="home-hero-facts" aria-label="Rental details">
              <div><span>From</span><strong>$350 / day</strong></div>
              <div><span>Serving</span><strong>Germantown &amp; nearby</strong></div>
              <div><span>Capacity</span><strong>{SAUNA_CAPACITY}</strong></div>
              <div><span>Stay longer</span><strong>Save up to 40%</strong></div>
            </div>
          </div>
          <figure className="home-hero-visual">
            <Image
              src="/images/hero-clean.webp"
              alt="Ember's trailer sauna glowing at sunset."
              fill
              preload
              sizes="(max-width: 760px) 100vw, 52vw"
            />
            <div className="home-hero-mobile-cta">
              <Link className="home-button home-button-light" href="/book">Book your sauna</Link>
            </div>
            <figcaption>Ember No. 01 · Wood-fired in Maryland</figcaption>
          </figure>
        </section>

        <section className="home-intro">
          <div className="home-rule-label">The ritual, rehomed</div>
          <div className="home-intro-copy">
            <h2>Step out of the day.<br />Step into the heat.</h2>
            <div>
              <p>Ember is a private, wood-fired sauna built into a beautifully finished trailer. We bring it to backyards, cabins, retreats, and gatherings across Montgomery County and nearby communities.</p>
              <Link className="home-text-link dark" href="/sauna">See what’s inside <span aria-hidden="true">↗</span></Link>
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
            <Image src="/images/exterior-front.webp" alt="The rounded sauna trailer with a black exterior." fill sizes="(max-width: 760px) 58vw, 26vw" />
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

        <section className="home-rates" aria-labelledby="rates-heading">
          <div className="home-rates-copy">
            <p className="home-kicker">Make time for it</p>
            <h2 id="rates-heading">One day away.<br /><em>Without going away.</em></h2>
            <p>Daily rentals include the mobile sauna and flexible check-in. Choose consecutive days and your discount is applied automatically.</p>
            <Link className="home-button home-button-dark" href="/book">Check availability</Link>
          </div>
          <div className="home-rate-table">
            <div><span>Monday—Thursday</span><strong>$350</strong></div>
            <div><span>Friday</span><strong>$400</strong></div>
            <div><span>Saturday—Sunday</span><strong>$450</strong></div>
            <p>2 days <b>20% off</b> · 3 days <b>30% off</b> · 4+ days <b>40% off</b></p>
          </div>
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
    </>
  );
}