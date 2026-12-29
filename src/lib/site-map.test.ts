import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  AI_TRAINING_CRAWLERS,
  NOINDEX_PATHS,
  PUBLIC_PAGES,
  ROBOTS_DISALLOWED_PATHS,
  SEARCH_CRAWLERS,
  SITE_URL,
  buildRobots,
  buildSitemap,
} from "./site-map";

const appDir = path.resolve(__dirname, "../app");
const asPrefix = (pattern: string) => pattern.replace(/\/?:path\*$/, "");

describe("sitemap", () => {
  it("lists only pages that exist in the app", () => {
    for (const page of PUBLIC_PAGES) {
      const file = path.join(appDir, page.path, "page.tsx");
      expect(existsSync(file), `${page.path} has no page.tsx`).toBe(true);
    }
  });

  it("uses the canonical domain for every URL", () => {
    const urls = buildSitemap().map((entry) => entry.url);
    expect(urls[0]).toBe("https://www.mobilesaunarent.com");
    for (const url of urls) {
      expect(url.startsWith(SITE_URL)).toBe(true);
      expect(url).not.toMatch(/\/$/);
    }
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("includes the key public pages and the landing pages", () => {
    const paths = PUBLIC_PAGES.map((page) => page.path);
    expect(paths).toEqual(expect.arrayContaining([
      "/",
      "/pricing",
      "/book",
      "/service-area",
      "/sauna-rental-montgomery-county",
      "/sauna-rental-events",
    ]));
  });

  it("never lists private, checkout, redirect, or API routes", () => {
    for (const page of PUBLIC_PAGES) {
      expect(page.path).not.toMatch(/^\/(admin|api)(\/|$)|^\/book\/|^\/agreement\/invite|^\/policy$/);
      for (const pattern of NOINDEX_PATHS) {
        expect(page.path.startsWith(asPrefix(pattern))).toBe(false);
      }
    }
  });
});

describe("robots", () => {
  it("points crawlers to the sitemap", () => {
    expect(buildRobots().sitemap).toBe("https://www.mobilesaunarent.com/sitemap.xml");
  });

  it("welcomes search and AI-answer crawlers with the same rules as everyone", () => {
    const [main] = [buildRobots().rules].flat();
    expect(main.userAgent).toEqual(expect.arrayContaining(["*", "Googlebot", "Bingbot", "OAI-SearchBot", "PerplexityBot", "Claude-SearchBot"]));
    expect(main.allow).toBe("/");
    expect(main.disallow).toEqual(["/admin/", "/api/"]);
    expect(SEARCH_CRAWLERS).not.toContain("GPTBot");
  });

  it("does not block CSS, JavaScript, or images", () => {
    for (const blocked of ROBOTS_DISALLOWED_PATHS) {
      expect(["/_next/", "/images/", "/opengraph-image.png"].some((p) => p.startsWith(blocked))).toBe(false);
    }
  });

  it("leaves noindex pages crawlable so search engines can see the noindex header", () => {
    for (const pattern of ["/book/details", "/book/payment", "/book/confirmation", "/agreement/invite/:path*"]) {
      expect(NOINDEX_PATHS).toContain(pattern);
      expect(ROBOTS_DISALLOWED_PATHS.some((blocked) => asPrefix(pattern).startsWith(blocked))).toBe(false);
    }
  });

  it("can block AI training crawlers without touching search crawlers", () => {
    const rules = [buildRobots(true).rules].flat();
    expect(rules).toHaveLength(2);
    expect(rules[1]).toEqual({ userAgent: [...AI_TRAINING_CRAWLERS], disallow: "/" });
    expect(rules[1].userAgent).toContain("GPTBot");
    expect(rules[0].userAgent).toContain("OAI-SearchBot");
    expect([buildRobots(false).rules].flat()).toHaveLength(1);
  });
});
