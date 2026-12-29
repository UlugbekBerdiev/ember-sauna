import type { MetadataRoute } from "next";
import { buildSitemap } from "@/lib/site-map";

export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap();
}
