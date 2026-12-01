import Image from "next/image";
import Link from "next/link";
import { HomeCarousel } from "@/components/home-carousel";
import { Footer, Header } from "@/components/site-shell";
import { sitePhotos } from "@/lib/site-photos";

const steps = [
  ["01", "Choose the days", "Open days on the calendar, then a check-in and a check-out."],
  ["02", "We deliver", "The trailer is set up at an approved place before you arrive."],
  ["03", "Take the heat", "One day checks out the next morning. A longer stay ends on the last day you chose."],
];

const rates = [
  ["Monday – Thursday", "$350"],
  ["Friday", "$400"],
  ["Saturday – Sunday", "$450"],
] as const;

export default function Home() {
  return (
    <>
      <Header showLogo={false} />
      <main className="home">
        <section className="home-hero">
          <Image
            className="home-hero-photo"
            src="/images/hero-clean.webp"
            alt="The Ember trailer sauna at sunset, cedar glowing through the glass, with the Ember Sauna Co. wordmark above."
            width={926}
            height={1044}
            preload
            sizes="(max-width: 900px) 100vw, 52vw"
          />
          <div className="home-hero-copy">
            <p className="home-kicker">Mobile sauna</p>
            <h1>A private fire, brought to the place you already love.</h1>
            <p>Cedar, glass, and a stove that actually heats. We deliver the trailer and leave the ritual with you.</p>
            <div className="home-actions">
              <Link className="button" href="/book">Book now</Link>
              <Link className="home-text-link" href="/sauna">See the sauna</Link>
            </div>
          </div>
        </section>

        <section className="home-steps" aria-labelledby="home-steps-title">
          <h2 id="home-steps-title" className="sr-only">How a rental works</h2>
          <ol>
            {steps.map(([number, title, text]) => (
              <li key={number}>
                <span>{number}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="home-gallery" aria-labelledby="home-gallery-title">
          <div className="home-gallery-copy">
            <p className="home-kicker">The trailer</p>
            <h2 id="home-gallery-title">Inside the glass.</h2>
            <p>Photographs of this sauna, not a rendering. Move through them at your own pace.</p>
          </div>
          <HomeCarousel photos={sitePhotos} />
        </section>

        <section className="home-rates" aria-labelledby="home-rates-title">
          <div className="home-rates-copy">
            <p className="home-kicker">Day rates</p>
            <h2 id="home-rates-title">The day you arrive sets the rate.</h2>
            <p className="home-note">Rates are approved local placeholders for this implementation phase and must remain configurable before launch.</p>
          </div>
          <dl>
            {rates.map(([label, price]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{price}<small> / day</small></dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="home-close">
          <p className="home-kicker">Damascus, Maryland</p>
          <h2>Reserve the quiet.</h2>
          <Link className="button" href="/book">Check the calendar</Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
