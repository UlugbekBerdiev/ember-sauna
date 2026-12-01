"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import type { SitePhoto } from "@/lib/site-photos";

export function PhotoGallery({ title, photos }: { title: string; photos: SitePhoto[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const active = index === null ? null : photos[index];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (index === null) {
      if (dialog.open) dialog.close();
      return;
    }
    if (!dialog.open) dialog.showModal();
  }, [index]);

  useEffect(() => {
    if (index === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight") {
        setIndex((current) => (current === null ? current : (current + 1) % photos.length));
      }
      if (event.key === "ArrowLeft") {
        setIndex((current) => (current === null ? current : (current - 1 + photos.length) % photos.length));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, photos.length]);

  function scrollRow(direction: number) {
    scrollerRef.current?.scrollBy({ left: direction * 280, behavior: "smooth" });
  }

  return (
    <div className="photo-group">
      <div className="photo-group-head">
        <h2 className="gallery-title">{title}</h2>
        <div className="gallery-nav">
          <button type="button" aria-label={`Show earlier ${title.toLowerCase()} photos`} onClick={() => scrollRow(-1)}>‹</button>
          <button type="button" aria-label={`Show more ${title.toLowerCase()} photos`} onClick={() => scrollRow(1)}>›</button>
        </div>
      </div>
      <div className="gallery-row" ref={scrollerRef} tabIndex={0} aria-label={`${title} photos`}>
        {photos.map((photo, photoIndex) => (
          <button className="gallery-card" type="button" key={photo.src} onClick={() => setIndex(photoIndex)}>
            <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 760px) 78vw, 260px" />
          </button>
        ))}
      </div>
      <dialog
        className="photo-dialog"
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={() => setIndex(null)}
        onClick={(event) => {
          if (event.target === dialogRef.current) setIndex(null);
        }}
      >
        {active && (
          <div className="photo-dialog-frame">
            <p id={titleId} className="sr-only">{active.alt}</p>
            <Image
              className="lightbox-photo"
              src={active.src}
              alt={active.alt}
              width={active.width}
              height={active.height}
              sizes="92vw"
            />
            <div className="photo-dialog-bar">
              <button type="button" onClick={() => setIndex((current) => (current === null ? current : (current - 1 + photos.length) % photos.length))} aria-label="Previous photo">‹</button>
              <button type="button" onClick={() => setIndex(null)} aria-label="Close photo">Close</button>
              <button type="button" onClick={() => setIndex((current) => (current === null ? current : (current + 1) % photos.length))} aria-label="Next photo">›</button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
