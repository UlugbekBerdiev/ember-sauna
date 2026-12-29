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
 * Left out on purpose (and sent with a noindex header, see NOINDEX_PATHS):
 * - /book/details, /book/payment, /book/confirmation: checkout steps
 * - /agreement/invite/[token]: private, per-customer links
 * - /admin/**, /api/**: private dashboards and API routes
 * Also left out: /policy, which permanently redirects to /agreement.
 */
export const PUBLIC_PAGES: readonly PublicPage[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/book", changeFrequency: "weekly", priority: 0.9 },
  { path: "/pricing", changeFrequency: "monthly", priority: 0.9 },
  { path: "/sauna", changeFrequency: "monthly", priority: 0.8 },
  { path: "/service-area", changeFrequency: "monthly", priority: 0.8 },
  { path: "/sauna-rental-montgomery-county", changeFrequency: "monthly", priority: 0.8 },
  { path: "/sauna-rental-events", changeFrequency: "monthly", priority: 0.7 },
  { path: "/faq", changeFrequency: "monthly", priority: 0.7 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.6 },
  { path: "/agreement", changeFrequency: "yearly", priority: 0.3 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
];

/**
 * Private routes, as next.config.ts `headers()` source patterns. Each response
 * gets `X-Robots-Tag: noindex, nofollow`. These pages must stay crawlable (not
 * blocked in robots.txt) so search engines can see that header and drop them.
 * Access control is separate: admin pages check the session on the server.
 */
export const NOINDEX_PATHS: readonly string[] = [
  "/admin/:path*",
  "/api/:path*",
  "/book/details",
  "/book/payment",
  "/book/confirmation",
  "/agreement/invite/:path*",
];

/** Crawling these has no value: sign-in redirects and JSON endpoints. */
export const ROBOTS_DISALLOWED_PATHS: readonly string[] = ["/admin/", "/api/"];

/**
 * Search and AI-answer crawlers we welcome by name. They get the same rules as
 * "*"; naming them documents intent (a crawler that matches a named group
 * ignores the "*" group, so the rules are repeated for them).
 * - Googlebot, Bingbot (also feeds Microsoft Copilot), DuckDuckBot, Applebot
 * - OAI-SearchBot and ChatGPT-User: ChatGPT search and links users open
 * - PerplexityBot and Perplexity-User: Perplexity answers
 * - Claude-SearchBot and Claude-User: Claude search and links users open
 */
export const SEARCH_CRAWLERS: readonly string[] = [
  "Googlebot",
  "Bingbot",
  "DuckDuckBot",
  "Applebot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Perplexity-User",
  "Claude-SearchBot",
  "Claude-User",
];

/**
 * Crawlers that collect pages to train AI models. They do not power search
 * answers: blocking them leaves ChatGPT, Perplexity, Claude and Copilot search
 * untouched. Owner's choice: set BLOCK_AI_TRAINING_CRAWLERS to true to block.
 */
export const AI_TRAINING_CRAWLERS: readonly string[] = [
  "GPTBot",
  "Google-Extended",
  "ClaudeBot",
  "CCBot",
  "Applebot-Extended",
  "meta-externalagent",
];

export const BLOCK_AI_TRAINING_CRAWLERS = false;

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

export function buildRobots(blockTraining = BLOCK_AI_TRAINING_CRAWLERS): MetadataRoute.Robots {
  // CSS, JavaScript (/_next/) and public images stay crawlable: nothing below blocks them.
  const rules: MetadataRoute.Robots["rules"] = [
    {
      userAgent: [...SEARCH_CRAWLERS, "*"],
      allow: "/",
      disallow: [...ROBOTS_DISALLOWED_PATHS],
    },
  ];
  if (blockTraining) {
    rules.push({ userAgent: [...AI_TRAINING_CRAWLERS], disallow: "/" });
  }
  return { rules, sitemap: `${SITE_URL}/sitemap.xml` };
}
