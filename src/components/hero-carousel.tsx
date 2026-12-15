"use client";

import Image from "next/image";
import { useRef, useState } from "react";

export type HeroPhoto = { src: string; alt: string };

/** Swipeable photo strip for the home hero. Photos are shown whole (never cropped). */
export function HeroCarousel({ photos }: { photos: HeroPhoto[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  function show(next: number) {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const wrapped = (next + photos.length) % photos.length;
    scroller.scrollTo({ left: wrapped * scroller.clientWidth, behavior: "smooth" });
    setIndex(wrapped);
  }

  function onScroll() {
    const scroller = scrollerRef.current;
    if (!scroller || scroller.clientWidth === 0) return;
    setIndex(Math.round(scroller.scrollLeft / scroller.clientWidth));
  }

  return (
    <div className="hero-carousel" aria-roledescription="carousel" aria-label="Photos of the Ember sauna">
      <div className="hero-track" ref={scrollerRef} onScroll={onScroll}>
        {photos.map((photo, photoIndex) => (
          <div className="hero-slide" key={`${photo.src}-${photoIndex}`} aria-hidden={photoIndex !== index}>
            <Image className="hero-slide-backdrop" src={photo.src} alt="" fill sizes="20vw" aria-hidden="true" />
            <Image
              className="hero-slide-photo"
              src={photo.src}
              alt={photo.alt}
              fill
              preload={photoIndex === 0}
              sizes="(max-width: 760px) 100vw, 52vw"
            />
          </div>
        ))}
      </div>
      <button className="hero-arrow prev" type="button" aria-label="Previous photo" onClick={() => show(index - 1)}>‹</button>
      <button className="hero-arrow next" type="button" aria-label="Next photo" onClick={() => show(index + 1)}>›</button>
      <div className="hero-dots">
        {photos.map((photo, photoIndex) => (
          <button
            key={`${photo.src}-${photoIndex}`}
            type="button"
            aria-label={`Show photo ${photoIndex + 1} of ${photos.length}`}
            aria-current={photoIndex === index ? "true" : undefined}
            onClick={() => show(photoIndex)}
          />
        ))}
      </div>
    </div>
  );
}
