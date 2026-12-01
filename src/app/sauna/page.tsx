import Link from "next/link";
import { FramedPhoto } from "@/components/framed-photo";
import { PageFrame } from "@/components/page-frame";
import { PhotoGallery } from "@/components/photo-gallery";
import { exteriorPhotos, interiorPhotos, photoBySrc } from "@/lib/site-photos";

const leadPhoto = photoBySrc("/images/exterior-side.webp");

export const metadata = { title: "The Sauna" };

export default function SaunaPage() {
  return (
    <PageFrame eyebrow="The experience" title="The Sauna" intro="A private mobile ritual designed to bring authentic heat into the open air.">
      <section className="section">
        <div className="container split">
          <FramedPhoto photo={leadPhoto} sizes="(max-width: 760px) 100vw, 520px" />
          <div>
            <p className="eyebrow">Built around the ritual</p>
            <h2 className="title">Heat. Reset. Reconnect.</h2>
            <p>Warm cedar, a Harvia wood stove, and glass doors. These photos are the trailer we deliver.</p>
            <p className="placeholder-note">Capacity and overall dimensions are not listed yet. They will be added after they are confirmed.</p>
          </div>
        </div>
        <div className="container gallery-block">
          <PhotoGallery title="Exterior" photos={exteriorPhotos} />
          <PhotoGallery title="Interior" photos={interiorPhotos} />
        </div>
      </section>
      <section className="section section-dark">
        <div className="container feature-grid">
          {[["Natural", "An outdoor experience grounded in natural surroundings."], ["Authentic heat", "A focused sauna ritual without distracting extras."], ["Anywhere you go", "A trailer-based setup delivered to an approved location."], ["Relax & reset", "Private time to slow down, warm up, and reconnect."]].map(([title, text]) => <article className="feature" key={title}><h3>{title}</h3><p>{text}</p></article>)}
        </div>
      </section>
      <section className="section"><div className="container"><h2 className="title">Bring the heat to you.</h2><Link className="button" href="/book">Book this experience</Link></div></section>
    </PageFrame>
  );
}
