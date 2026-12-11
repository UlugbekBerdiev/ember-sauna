import Image from "next/image";
import { FREE_DELIVERY_MILES, SERVICE_AREA_HUB } from "@/lib/site-contact";

const MAP_SRC = "/images/service-area-map.png";
const MAP_WIDTH = 886;
const MAP_HEIGHT = 732;

/** User-provided service-area map centered on the Damascus hub. */
export function ServiceAreaMap() {
  return (
    <figure className="service-area-map">
      <div className="service-area-map-frame">
        <Image
          className="service-area-map-image"
          src={MAP_SRC}
          alt={`Service area map centered on ${SERVICE_AREA_HUB.address}. Free delivery within about ${FREE_DELIVERY_MILES} miles of Damascus, MD.`}
          width={MAP_WIDTH}
          height={MAP_HEIGHT}
          sizes="(max-width: 900px) 100vw, 1120px"
          priority
        />
      </div>
      <figcaption>
        Service area from {SERVICE_AREA_HUB.label} ({SERVICE_AREA_HUB.address}). Free delivery up to{" "}
        {FREE_DELIVERY_MILES} miles; beyond that, a $2 per mile one-way fee applies.
      </figcaption>
    </figure>
  );
}
