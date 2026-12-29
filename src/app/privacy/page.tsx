import { PageFrame } from "@/components/page-frame";
import { COMPANY_ADDRESS, PUBLIC_PHONE } from "@/lib/site-contact";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Privacy policy",
  description: "What Ember Sauna Co. collects when you book or contact us, and how it is used.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <PageFrame eyebrow="Your information" title="Privacy policy" intro="What we collect, why, and who helps us handle it.">
      <section className="section">
        <div className="narrow legal">
          <p>Effective December 14, 2026. Ember Sauna Co. is a trade name of BekaSolutions LLC.</p>

          <h2>What we collect</h2>
          <ul>
            <li><strong>Booking details:</strong> your name, email, phone number, delivery address, delivery notes, dates and times, promo code, and your acceptance of the rental agreement.</li>
            <li><strong>Messages:</strong> what you send through the contact form, with your name, email and phone number if you give it.</li>
            <li><strong>Payments:</strong> card payments are processed by Stripe. Your full card number is not stored by us. We keep the amount, status and Stripe reference.</li>
            <li><strong>Visit information:</strong> our hosting and ad tools may receive your IP address, browser and device type, and the pages you view.</li>
          </ul>

          <h2>How we use it</h2>
          <p>To take and manage bookings, deliver and pick up the sauna, collect payment, send booking messages, answer questions, keep records, and see whether our ads lead to bookings.</p>

          <h2>Who helps us</h2>
          <p>We share what is needed with the companies that run parts of this service: Stripe (payments), Vercel (website hosting), our database provider, and our email and text message providers. We may also disclose information when the law requires it.</p>

          <h2>Advertising and cookies</h2>
          <p>We may use Google Tag Manager, the Google tag and the Meta Pixel to measure ads on Google, Facebook and Instagram. These tools set cookies or similar identifiers and receive the pages you view and actions such as starting or completing a booking, the booking amount, or tapping our phone number. We do not send them your name, email, phone number or address.</p>
          <p>
            You can limit this in your browser&apos;s cookie settings, in{" "}
            <a href="https://myadcenter.google.com" rel="noopener noreferrer" target="_blank">Google My Ad Center</a>{" "}
            and in your Facebook or Instagram ad preferences. If your browser sends a Global Privacy Control signal, we do not load these tools.
          </p>

          <h2>Your choices</h2>
          <p>To ask what we hold about you, or to have it corrected or deleted, contact us. We may need to keep some records, for example of payments and signed agreements.</p>

          <h2>Contact</h2>
          <p>
            {COMPANY_ADDRESS.formatted}
            <br />
            <a href={PUBLIC_PHONE.href}>{PUBLIC_PHONE.display}</a>
          </p>
        </div>
      </section>
    </PageFrame>
  );
}
