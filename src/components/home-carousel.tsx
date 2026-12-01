"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { SitePhoto } from "@/lib/site-photos";

export function HomeCarousel({ photos }: { photos: SitePhoto[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduceMotion(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (reduceMotion || photos.length < 2) return;
    const timer = window.setInterval(() => {
      if (pausedRef.current) return;
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const next = (Math.round(scroller.scrollLeft / scroller.clientWidth) + 1) % photos.length;
      scroller.scrollTo({ left: next * scroller.clientWidth, behavior: "smooth" });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [photos.length, reduceMotion]);

  function show(next: number) {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const wrapped = (next + photos.length) % photos.length;
    scroller.scrollTo({
      left: wrapped * scroller.clientWidth,
      behavior: reduceMotion ? "auto" : "smooth",
    });
    setIndex(wrapped);
  }

  function onScroll() {
    const scroller = scrollerRef.current;
    if (!scroller || scroller.clientWidth === 0) return;
    setIndex(Math.round(scroller.scrollLeft / scroller.clientWidth));
  }

  return (
    <div
      className="home-carousel"
      aria-roledescription="carousel"
      aria-label="Photos of the Ember sauna"
      onMouseEnter={() => { pausedRef.current = true; }}
      onMouseLeave={() => { pausedRef.current = false; }}
      onFocusCapture={() => { pausedRef.current = true; }}
      onBlurCapture={() => { pausedRef.current = false; }}
    >
      <div className="carousel-track" ref={scrollerRef} onScroll={onScroll}>
        {photos.map((photo, photoIndex) => (
          <div className="carousel-slide" key={photo.src} aria-hidden={photoIndex !== index}>
            <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 760px) 100vw, 1120px" />
          </div>
        ))}
      </div>
      <div className="carousel-meta">
        <button className="carousel-arrow prev" type="button" aria-label="Previous photo" onClick={() => show(index - 1)}>Prev</button>
        <p className="carousel-count">{String(index + 1).padStart(2, "0")} <span>/ {String(photos.length).padStart(2, "0")}</span></p>
        <button className="carousel-arrow next" type="button" aria-label="Next photo" onClick={() => show(index + 1)}>Next</button>
      </div>
      <div className="carousel-dots">
        {photos.map((photo, photoIndex) => (
          <button
            key={photo.src}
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
