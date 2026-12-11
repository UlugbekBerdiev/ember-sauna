import Link from "next/link";
import { FramedPhoto } from "@/components/framed-photo";
import { PageFrame } from "@/components/page-frame";
import { SpecialPackageRequestCtas } from "@/components/special-package-request-ctas";
import { SERVICE_AREA_COPY } from "@/lib/site-contact";
import { photoBySrc } from "@/lib/site-photos";
import {
  SPECIAL_ADD_ONS,
  SPECIAL_PACKAGE_INSTRUCTIONS,
  SPECIAL_PACKAGES,
  formatPackageRate,
} from "@/lib/special-packages";

const pricingPhoto = photoBySrc("/images/exterior-rear.webp");

export const metadata = { title: "Pricing" };

const rates = [
  ["Monday–Thursday", "$350", "per day"],
  ["Friday", "$400", "per day"],
  ["Saturday–Sunday", "$450", "per day"],
];

const discounts = [
  ["2 days", "20% off"],
  ["3 days", "30% off"],
  ["4+ days", "40% off"],
];

export default function PricingPage() {
  return (
    <PageFrame className="pricing-page" eyebrow="Simple daily rentals" title="Rates" intro="Choose one day or stay in the heat longer. The calendar shows each day's rate before you continue.">
      <section className="section">
        <div className="container">
          <FramedPhoto className="wide" photo={pricingPhoto} sizes="(max-width: 760px) 100vw, 1120px" />
          <p className="placeholder-note">Local development pricing — approved as placeholders, not final published business rates.</p>
          <div className="price-grid">{rates.map(([label, price, unit]) => <div className="price-block" key={label}><p>{label}</p><p className="price">{price}</p><p>{unit}</p></div>)}</div>
          <p>Choose a check-in time from 8:00 AM through 10:00 PM (default 5:00 PM) and a check-out time from 7:00 AM through 10:00 PM. Rental days follow the elapsed time from check-in to check-out: 24 hours or less is one day. One-day stays default to checkout two hours before check-in the next day (and cannot check out later). Multi-day stays default to one hour before check-in on the checkout date.</p>
        </div>
      </section>
      <section className="section section-dark pricing-multiday">
        <div className="container split">
          <div><p className="eyebrow">Stay longer</p><h2 className="title">Multi-day savings</h2><p>Discounts apply automatically to the combined daily-rate subtotal.</p></div>
          <div className="pricing-discount-list">{discounts.map(([days, discount]) => <div className="summary-line price-block" key={days}><strong>{days}</strong><span className="price price-secondary">{discount}</span></div>)}</div>
        </div>
      </section>
      <section className="section pricing-before">
        <div className="container">
          <h2 className="title">Before you book</h2>
          <p className="lead">{SERVICE_AREA_COPY} Taxes, deposits, and other extras are confirmed before payment when they apply.</p>
          <p>Any applicable amounts will be itemized before payment once configured. No cancellation, deposit, or legal policy is implied here.</p>
          <Link className="button" href="/book">Choose your dates</Link>
        </div>
      </section>

      <section className="section section-dark" id="special-packages">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">By request</p>
            <h2 className="title">Special packages &amp; events</h2>
            <p className="lead">{SPECIAL_PACKAGE_INSTRUCTIONS}</p>
          </div>

          <div className="package-list">
            {SPECIAL_PACKAGES.map((pkg) => (
              <article className="package-block" key={pkg.id} id={pkg.id}>
                <div className="package-copy">
                  <h3 className="package-title">{pkg.title}</h3>
                  <p>{pkg.blurb}</p>
                  {pkg.prominentNote ? <p className="package-note package-note-strong">{pkg.prominentNote}</p> : null}
                  {pkg.notes.map((note) => (
                    <p className="package-note" key={note}>{note}</p>
                  ))}
                </div>
                <div className="package-rates">
                  {pkg.rates.map((rate) => (
                    <div className="summary-line price-block" key={rate.label}>
                      <strong>{rate.label}</strong>
                      <span className="price package-price">{formatPackageRate(rate)}</span>
                    </div>
                  ))}
                </div>
                <SpecialPackageRequestCtas />
              </article>
            ))}

            <article className="package-block" id="add-ons">
              <div className="package-copy">
                <h3 className="package-title">Add-ons</h3>
                <p>Optional extras for any special package or event session.</p>
              </div>
              <div className="package-rates">
                {SPECIAL_ADD_ONS.map((rate) => (
                  <div className="summary-line price-block" key={rate.label}>
                    <strong>{rate.label}</strong>
                    <span className="price package-price">{formatPackageRate(rate)}</span>
                  </div>
                ))}
              </div>
              <SpecialPackageRequestCtas />
            </article>
          </div>

          <div className="package-footer-cta">
            <SpecialPackageRequestCtas heading="Ready to request a special package?" />
          </div>
        </div>
      </section>
    </PageFrame>
  );
}
