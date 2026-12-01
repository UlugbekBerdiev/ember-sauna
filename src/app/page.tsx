import Image from "next/image";
import Link from "next/link";
import { HomeCarousel } from "@/components/home-carousel";
import { Footer, Header } from "@/components/site-shell";
import { sitePhotos } from "@/lib/site-photos";

const steps = [
  ["01", "Choose the days", "Pick one or more open days, then set a check-in time and a check-out time."],
  ["02", "We deliver", "The trailer arrives at an approved spot and is set up before you step in."],
  ["03", "Take the heat", "A one-day rental checks out the next day. A longer stay checks out on the last day you selected."],
];

const rates = [
  ["Monday–Thursday", "$350", false],
  ["Friday", "$400", true],
  ["Saturday–Sunday", "$450", false],
] as const;

export default function Home() {
  return (
    <>
      <Header showLogo={false} />
      <main className="home">
        <section className="home-hero" aria-label="Ember Sauna Co.">
          <Image
            className="home-hero-photo"
            src="/images/hero-clean.webp"
            alt="The Ember trailer sauna at sunset, with the cedar interior glowing through the glass and the Ember Sauna Co. wordmark above."
            width={926}
            height={1044}
            preload
            sizes="(max-width: 800px) 100vw, 70vh"
          />
        </section>

        <section className="home-intro">
          <div>
            <p className="home-kicker">Mobile sauna</p>
            <h1>A private fire, delivered to the place you already love.</h1>
          </div>
          <div className="home-intro-side">
            <p>Cedar benches, a glass front, and a stove that actually heats. Ember brings the trailer to an approved location and leaves the ritual to you.</p>
            <div className="home-actions">
              <Link className="button" href="/book">Book now</Link>
              <Link className="button button-outline" href="/sauna">See the sauna</Link>
            </div>
          </div>
        </section>

        <section className="home-steps" aria-labelledby="home-steps-title">
          <h2 id="home-steps-title" className="sr-only">How a rental works</h2>
          <ol>
            {steps.map(([number, title, text]) => (
              <li key={number}>
                <span>{number}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="home-gallery" aria-labelledby="home-gallery-title">
          <div className="home-gallery-copy">
            <p className="home-kicker">The trailer</p>
            <h2 id="home-gallery-title">Look through the glass.</h2>
            <p>Real photos of the sauna, inside and out. Swipe, or use the arrows.</p>
          </div>
          <HomeCarousel photos={sitePhotos} />
        </section>

        <section className="home-rates" aria-labelledby="home-rates-title">
          <div>
            <p className="home-kicker">Day rates</p>
            <h2 id="home-rates-title">Priced by the day you arrive.</h2>
            <p className="home-note">Rates are approved local placeholders for this implementation phase and must remain configurable before launch.</p>
          </div>
          <ul>
            {rates.map(([label, price, marked]) => (
              <li key={label} className={marked ? "is-marked" : undefined}>
                <span>{label}</span>
                <strong>{price}</strong>
                <small>per day</small>
              </li>
            ))}
          </ul>
        </section>

        <section className="home-close">
          <p className="home-kicker">Near Damascus, Maryland</p>
          <h2>Save the day. We’ll bring the heat.</h2>
          <Link className="button" href="/book">Check the calendar</Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
