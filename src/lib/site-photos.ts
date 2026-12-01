export type SitePhoto = {
  src: string;
  alt: string;
  width: number;
  height: number;
  group: "exterior" | "interior";
};

export const sitePhotos: SitePhoto[] = [
  {
    src: "/images/exterior-front.webp",
    alt: "The Ember trailer sauna on a lawn, with glass doors, a wood deck, and the mesh ramp down.",
    width: 768,
    height: 1024,
    group: "exterior",
  },
  {
    src: "/images/exterior-side.webp",
    alt: "Side view of the mobile sauna, with a black shingle roof, cedar siding, and a stainless chimney.",
    width: 768,
    height: 1024,
    group: "exterior",
  },
  {
    src: "/images/exterior-rear.webp",
    alt: "Rear three-quarter view of the trailer sauna parked on grass under a clear sky.",
    width: 768,
    height: 1024,
    group: "exterior",
  },
  {
    src: "/images/exterior-entry.webp",
    alt: "Front of the sauna, looking through the glass doors at the benches and heater.",
    width: 768,
    height: 1024,
    group: "exterior",
  },
  {
    src: "/images/exterior-doors.webp",
    alt: "Straight-on view of the sauna doors, the cedar interior, and the entry ramp.",
    width: 768,
    height: 1024,
    group: "exterior",
  },
  {
    src: "/images/exterior-pets.webp",
    alt: "The trailer sauna from behind, with a beagle and a cat beside the wheel.",
    width: 768,
    height: 1024,
    group: "exterior",
  },
  {
    src: "/images/interior-heater.webp",
    alt: "Harvia wood stove topped with stones, next to a cedar bench, bucket, and ladle.",
    width: 768,
    height: 1024,
    group: "interior",
  },
  {
    src: "/images/interior-stove-door.webp",
    alt: "Harvia heater beside the curved glass door, with a bucket and ladle on the bench.",
    width: 768,
    height: 1024,
    group: "interior",
  },
  {
    src: "/images/interior-benches.webp",
    alt: "Cedar benches with warm light underneath, a thermometer on the wall, and the heater at the right.",
    width: 768,
    height: 1024,
    group: "interior",
  },
  {
    src: "/images/interior-corner-light.webp",
    alt: "L-shaped cedar benches with sunlight coming through the sauna window.",
    width: 768,
    height: 1024,
    group: "interior",
  },
  {
    src: "/images/interior-window.webp",
    alt: "Upper and lower cedar benches beside the curved window.",
    width: 768,
    height: 1024,
    group: "interior",
  },
  {
    src: "/images/interior-gauges.webp",
    alt: "The bench wall with a thermometer and hygrometer mounted above the seats.",
    width: 768,
    height: 1024,
    group: "interior",
  },
  {
    src: "/images/interior-corner.webp",
    alt: "Corner benches in the cedar sauna, with sunlight across the slats.",
    width: 768,
    height: 1024,
    group: "interior",
  },
];

export const exteriorPhotos = sitePhotos.filter((photo) => photo.group === "exterior");
export const interiorPhotos = sitePhotos.filter((photo) => photo.group === "interior");

export function photoBySrc(src: string) {
  const photo = sitePhotos.find((item) => item.src === src);
  if (!photo) throw new Error(`Missing site photo ${src}`);
  return photo;
}
