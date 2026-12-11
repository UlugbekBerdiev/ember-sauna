"use client";

import { useEffect, useState } from "react";
import {
  SERVICE_AREA_REGIONS,
  type ServiceAreaRegion,
  type ServiceAreaRegionId,
} from "@/lib/site-contact";

const REGION_IDS = new Set<ServiceAreaRegionId>(["md", "va", "wv", "dc"]);

function readRegionFromLocation(): ServiceAreaRegionId | null {
  if (typeof window === "undefined") return null;

  const hash = window.location.hash.replace(/^#/, "").toLowerCase();
  if (REGION_IDS.has(hash as ServiceAreaRegionId)) {
    return hash as ServiceAreaRegionId;
  }

  const query = new URLSearchParams(window.location.search).get("region")?.toLowerCase();
  if (query && REGION_IDS.has(query as ServiceAreaRegionId)) {
    return query as ServiceAreaRegionId;
  }

  return null;
}

export function ServiceAreaRegions({ regions = SERVICE_AREA_REGIONS }: { regions?: readonly ServiceAreaRegion[] }) {
  const [activeId, setActiveId] = useState<ServiceAreaRegionId | null>(null);

  useEffect(() => {
    const sync = () => {
      const selected = readRegionFromLocation();
      setActiveId(selected);
      if (!selected) return;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById(selected)?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    };

    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  return (
    <div className="service-region-grid">
      {regions.map((region) => (
        <article
          key={region.id}
          id={region.id}
          className={activeId === region.id ? "service-region is-active" : "service-region"}
          data-region={region.id}
        >
          <p className="service-region-code">{region.code}</p>
          <h3 className="service-region-name">{region.name}</h3>
          <p>{region.summary}</p>
        </article>
      ))}
    </div>
  );
}
