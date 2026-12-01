import Link from "next/link";
import { FramedPhoto } from "@/components/framed-photo";
import { PageFrame } from "@/components/page-frame";
import { photoBySrc } from "@/lib/site-photos";

const faqPhoto = photoBySrc("/images/interior-window.webp");

export const metadata = { title: "FAQ" };

const faqs = [
  ["Where do you deliver?", "The current service-area direction is approximately a 30-minute drive from Damascus, Maryland. Your exact address will be checked when delivery zones are configured."],
  ["How long is a rental day?", "Choose a check-in time from 8:00 AM through 10:00 PM and a check-out time from 7:00 AM through 10:00 PM. A one-day rental checks out the next day. A multi-day rental checks out on the last selected day."],
  ["Can I rent for more than one day?", "Yes. Select consecutive or individual dates in the booking calendar. The current placeholder discount schedule applies 20% for 2 days, 30% for 3 days, and 40% for 4 or more days."],
  ["What is included?", "The final equipment and inclusion list is still awaiting owner confirmation. It will be shown here and during booking before launch."],
  ["How do I pay?", "Card payments are collected through Stripe's secure Payment Element. A one-time promo code can be applied on the payment step, including a code that covers the full total. A partial code stays unused until the card payment succeeds."],
  ["What is the cancellation policy?", "Cancellation and rescheduling terms are not yet approved. We will publish them only after owner and legal review, and before accepting a booking."],
];

export default function FAQPage() {
  return (
    <PageFrame eyebrow="Good to know" title="Frequently asked" intro="Straightforward answers about the current Ember booking experience.">
      <section className="section">
        <div className="narrow">
          <FramedPhoto className="wide" photo={faqPhoto} sizes="(max-width: 760px) 100vw, 760px" />
          {faqs.map(([question, answer]) => <details className="faq-item" key={question}><summary>{question}</summary><p>{answer}</p></details>)}
          <div style={{marginTop: "42px"}}><p className="eyebrow">Still curious?</p><Link className="button button-outline" href="/contact">Contact us</Link></div>
        </div>
      </section>
    </PageFrame>
  );
}
