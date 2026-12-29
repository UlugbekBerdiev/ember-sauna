import type { MetadataRoute } from "next";

/** Canonical production origin used in sitemap.xml and robots.txt. No trailing slash. */
export const SITE_URL = "https://www.mobilesaunarent.com";

type PublicPage = {
  path: string;
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;
  priority: number;
};

/**
 * Public, indexable pages. Add a page here when it should appear in search.
 *
 * Left out on purpose:
 * - /book/details, /book/payment, /book/confirmation: checkout steps
 * - /agreement/invite/[token]: private, per-customer links
 * - /policy: redirects to /agreement
 * - /admin/**, /api/**: private dashboards and API routes
 */
export const PUBLIC_PAGES: readonly PublicPage[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/book", changeFrequency: "weekly", priority: 0.9 },
  { path: "/pricing", changeFrequency: "monthly", priority: 0.9 },
  { path: "/sauna", changeFrequency: "monthly", priority: 0.8 },
  { path: "/service-area", changeFrequency: "monthly", priority: 0.8 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.7 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.6 },
  { path: "/agreement", changeFrequency: "yearly", priority: 0.3 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
];

/** Paths crawlers should skip. Matches the exclusions above. */
export const DISALLOWED_PATHS: readonly string[] = [
  "/admin/",
  "/api/",
  "/book/details",
  "/book/payment",
  "/book/confirmation",
  "/agreement/invite/",
];

export function absoluteUrl(path: string) {
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}

export function buildSitemap(): MetadataRoute.Sitemap {
  // No lastModified: a build-time date would claim every page changed on each
  // deploy, and search engines stop trusting lastmod values that are wrong.
  return PUBLIC_PAGES.map((page) => ({
    url: absoluteUrl(page.path),
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));
}

export function buildRobots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [...DISALLOWED_PATHS],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
