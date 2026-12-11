import Link from "next/link";
import {
  SERVICE_AREA_REGIONS,
  serviceAreaHref,
  type ServiceAreaRegionId,
} from "@/lib/site-contact";

export function ServiceAreaLinks({
  className,
  "aria-label": ariaLabel = "Service areas",
}: {
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <ul className={["service-area-links", className].filter(Boolean).join(" ")} aria-label={ariaLabel}>
      {SERVICE_AREA_REGIONS.map((region) => (
        <li key={region.id}>
          <Link
            className="service-area-chip"
            href={serviceAreaHref(region.id as ServiceAreaRegionId)}
            aria-label={`${region.name} service area`}
          >
            {region.code}
          </Link>
        </li>
      ))}
    </ul>
  );
}
