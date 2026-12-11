import { formatCurrency, formatMultiDayDiscountSummary, getDailyRateRows } from "@/lib/pricing";
import { FREE_DELIVERY_COPY } from "@/lib/site-contact";
import {
  HOME_PACKAGE_NOTES,
  SPECIAL_ADD_ONS,
  SPECIAL_PACKAGES,
  formatPackageRateFromParts,
} from "@/lib/special-packages";

function RateRow({
  label,
  price,
  fromPrefix,
}: {
  label: string;
  price: string;
  fromPrefix?: string;
}) {
  return (
    <div className="home-pricing-row">
      <span>{label}</span>
      <strong>
        {fromPrefix ? (
          <>
            <span className="home-pricing-from">{fromPrefix}</span>{" "}
          </>
        ) : null}
        {price}
      </strong>
    </div>
  );
}

export function HomePricingBand() {
  const dailyRows = getDailyRateRows();
  const privateSessions = SPECIAL_PACKAGES.find((pkg) => pkg.id === "private-sessions");
  const selfPickup = SPECIAL_PACKAGES.find((pkg) => pkg.id === "self-pickup");

  return (
    <section className="home-pricing-band" aria-labelledby="home-pricing-heading">
      <div className="home-pricing-band-inner">
        <header className="home-pricing-band-head">
          <h2 id="home-pricing-heading">Daily rental</h2>
        </header>

        <div className="home-pricing-block">
          {dailyRows.map((row) => (
            <RateRow key={row.label} label={row.label} price={formatCurrency(row.amountCents)} />
          ))}
        </div>

        <p className="home-pricing-discounts">{formatMultiDayDiscountSummary()}</p>

        {privateSessions ? (
          <div className="home-pricing-block">
            <h3 className="home-pricing-block-title">{privateSessions.title}</h3>
            {privateSessions.rates.map((rate) => {
              const { prefix, amount } = formatPackageRateFromParts(rate);
              return <RateRow key={rate.label} label={rate.label} fromPrefix={prefix} price={amount} />;
            })}
            {HOME_PACKAGE_NOTES[privateSessions.id] ? (
              <p className="home-pricing-note">{HOME_PACKAGE_NOTES[privateSessions.id]}</p>
            ) : null}
          </div>
        ) : null}

        {selfPickup ? (
          <div className="home-pricing-block">
            <h3 className="home-pricing-block-title">{selfPickup.title}</h3>
            {selfPickup.rates.map((rate) => {
              const { prefix, amount } = formatPackageRateFromParts(rate);
              return <RateRow key={rate.label} label={rate.label} fromPrefix={prefix} price={amount} />;
            })}
            {HOME_PACKAGE_NOTES[selfPickup.id] ? (
              <p className="home-pricing-note">{HOME_PACKAGE_NOTES[selfPickup.id]}</p>
            ) : null}
          </div>
        ) : null}

        <div className="home-pricing-block">
          <h3 className="home-pricing-block-title">Add-ons</h3>
          {SPECIAL_ADD_ONS.map((rate) => {
            const { prefix, amount } = formatPackageRateFromParts(rate);
            return <RateRow key={rate.label} label={rate.label} fromPrefix={prefix} price={amount} />;
          })}
        </div>

        <p className="home-pricing-delivery">{FREE_DELIVERY_COPY}</p>
      </div>
    </section>
  );
}
