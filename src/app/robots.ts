import type { MetadataRoute } from "next";
import { buildRobots } from "@/lib/site-map";

export default function robots(): MetadataRoute.Robots {
  return buildRobots();
}
