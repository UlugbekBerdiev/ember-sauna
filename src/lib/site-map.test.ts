import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DISALLOWED_PATHS, PUBLIC_PAGES, SITE_URL, buildRobots, buildSitemap } from "./site-map";

const appDir = path.resolve(__dirname, "../app");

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

  it("includes the key public pages", () => {
    const paths = PUBLIC_PAGES.map((page) => page.path);
    expect(paths).toEqual(expect.arrayContaining(["/", "/pricing", "/book", "/service-area"]));
  });

  it("never lists private, checkout, redirect, or API routes", () => {
    for (const page of PUBLIC_PAGES) {
      expect(page.path).not.toMatch(/^\/(admin|api)(\/|$)|^\/book\/|^\/agreement\/invite|^\/policy$/);
      for (const blocked of DISALLOWED_PATHS) {
        expect(page.path.startsWith(blocked)).toBe(false);
      }
    }
  });
});

describe("robots", () => {
  it("points crawlers to the sitemap and blocks private areas", () => {
    const robots = buildRobots();
    expect(robots.sitemap).toBe("https://www.mobilesaunarent.com/sitemap.xml");
    expect(robots.rules).toMatchObject({
      userAgent: "*",
      allow: "/",
      disallow: expect.arrayContaining(["/admin/", "/api/"]),
    });
  });
});
