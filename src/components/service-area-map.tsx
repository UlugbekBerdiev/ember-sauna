import { FREE_DELIVERY_MILES, SERVICE_AREA_HUB } from "@/lib/site-contact";

/**
 * Branded SVG map: Damascus hub with a ~30-mile free-delivery circle.
 * Geography is schematic (not survey-grade) for marketing clarity.
 */
export function ServiceAreaMap() {
  return (
    <figure className="service-area-map">
      <div className="service-area-map-frame" role="img" aria-label={`Map centered on ${SERVICE_AREA_HUB.label} with a green circle showing about ${FREE_DELIVERY_MILES} miles of free delivery`}>
        <svg
          className="service-area-map-svg"
          viewBox="0 0 800 520"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="service-map-glow" cx="48%" cy="46%" r="42%">
              <stop offset="0%" stopColor="#2a3328" />
              <stop offset="55%" stopColor="#171814" />
              <stop offset="100%" stopColor="#0e0f0d" />
            </radialGradient>
            <linearGradient id="service-land" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#23261f" />
              <stop offset="100%" stopColor="#1a1c17" />
            </linearGradient>
            <radialGradient id="service-radius-fill" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(61,143,90,0.34)" />
              <stop offset="70%" stopColor="rgba(61,143,90,0.18)" />
              <stop offset="100%" stopColor="rgba(61,143,90,0.05)" />
            </radialGradient>
          </defs>

          <rect width="800" height="520" fill="url(#service-map-glow)" />

          {/* Soft terrain bands */}
          <path
            d="M40 90 C160 40, 280 70, 390 55 C510 38, 620 80, 760 60 L760 460 C610 490, 470 455, 350 470 C220 486, 120 450, 40 430 Z"
            fill="url(#service-land)"
            stroke="#3c3023"
            strokeWidth="1.5"
          />
          <path
            d="M520 180 C610 160, 690 210, 740 250 L720 390 C640 360, 560 340, 500 300 Z"
            fill="#1c242c"
            opacity="0.55"
          />

          {/* State labels */}
          <text x="250" y="150" className="service-map-label">MD</text>
          <text x="310" y="310" className="service-map-label">VA</text>
          <text x="140" y="220" className="service-map-label">WV</text>
          <text x="430" y="235" className="service-map-label">DC</text>

          {/* 30-mile free delivery circle around Damascus */}
          <circle
            cx="384"
            cy="238"
            r="118"
            fill="url(#service-radius-fill)"
            stroke="#3d8f5a"
            strokeWidth="3"
          />
          <circle
            cx="384"
            cy="238"
            r="118"
            fill="none"
            stroke="#4ca86d"
            strokeWidth="1"
            strokeDasharray="6 8"
            opacity="0.7"
          />

          {/* Hub pin */}
          <circle cx="384" cy="238" r="18" fill="rgba(195,138,75,0.22)" />
          <circle cx="384" cy="238" r="8" fill="#c38a4b" stroke="#f2eee5" strokeWidth="2" />

          <text x="384" y="278" textAnchor="middle" className="service-map-hub">
            Damascus, MD
          </text>
          <text x="384" y="300" textAnchor="middle" className="service-map-caption">
            Free delivery · {FREE_DELIVERY_MILES} mi
          </text>
        </svg>
      </div>
      <figcaption>
        Green circle: free delivery up to {FREE_DELIVERY_MILES} miles from {SERVICE_AREA_HUB.label}
        {" "}({SERVICE_AREA_HUB.address}). Map is schematic for orientation.
      </figcaption>
    </figure>
  );
}
