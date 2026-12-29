import { describe, expect, it } from "vitest";
import { faqs } from "./faq-content";
import { buildLlmsTxt } from "./llms-txt";
import { DISCOUNTS, PLACEHOLDER_RATES } from "./pricing";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata, serviceJsonLd, siteJsonLd } from "./seo";
import { PUBLIC_PAGES, absoluteUrl } from "./site-map";

describe("pageMetadata", () => {
  it("sets a canonical URL and matching social tags", () => {
    const meta = pageMetadata({ title: "Pricing", description: "Rates.", path: "/pricing" });
    expect(meta.alternates?.canonical).toBe("/pricing");
    expect(meta.openGraph).toMatchObject({ url: "/pricing", title: "Pricing | Ember Sauna Co.", description: "Rates." });
    expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
    expect(meta.robots).toBeUndefined();
  });

  it("supports a full title without the brand suffix", () => {
    const meta = pageMetadata({ title: "Home title", description: "x", path: "/", absoluteTitle: true });
    expect(meta.title).toEqual({ absolute: "Home title" });
  });
});

describe("structured data", () => {
  const graph = siteJsonLd()["@graph"] as Record<string, unknown>[];
  const business = graph.find((node) => node["@type"] === "LocalBusiness")!;

  it("describes the business with verified details only", () => {
    expect(business).toMatchObject({
      name: "Ember Sauna Co.",
      legalName: "BekaSolutions LLC",
      telephone: "+14435370266",
      url: "https://www.mobilesaunarent.com",
      sameAs: ["https://www.instagram.com/ember_saunaco/"],
    });
    expect(business.address).toMatchObject({ addressLocality: "Damascus", addressRegion: "MD", postalCode: "20872" });
    // Nothing we cannot verify: no reviews, ratings, or opening hours.
    expect(business).not.toHaveProperty("aggregateRating");
    expect(business).not.toHaveProperty("review");
    expect(business).not.toHaveProperty("openingHoursSpecification");
  });

  it("lists the communities served", () => {
    const names = (business.areaServed as { name: string }[]).map((area) => area.name);
    expect(names).toEqual(expect.arrayContaining(["Germantown", "Rockville", "Bethesda", "Frederick", "Silver Spring", "Maryland"]));
  });

  it("prices the service from the live rate table", () => {
    const offers = serviceJsonLd("/pricing").offers as { price: number }[];
    expect(offers.map((offer) => offer.price)).toEqual(Object.values(PLACEHOLDER_RATES).map((cents) => cents / 100));
  });

  it("builds FAQ and breadcrumb markup", () => {
    const faq = faqJsonLd(faqs);
    expect((faq.mainEntity as unknown[]).length).toBe(faqs.length);
    const crumbs = breadcrumbJsonLd("Pricing", "/pricing").itemListElement as { item: string }[];
    expect(crumbs.map((crumb) => crumb.item)).toEqual(["https://www.mobilesaunarent.com", "https://www.mobilesaunarent.com/pricing"]);
  });

  it("serializes without characters that could break out of a script tag", () => {
    const json = JSON.stringify(siteJsonLd()).replace(/</g, "\\u003c");
    expect(json).not.toContain("<");
  });
});

describe("FAQ copy", () => {
  it("quotes the real daily rates and discounts", () => {
    const pricing = faqs.find((item) => item.question === "How much does a rental cost?")!;
    for (const cents of Object.values(PLACEHOLDER_RATES)) {
      expect(pricing.text).toContain(`$${cents / 100}`);
    }
    for (const days of [2, 3, 4]) {
      expect(pricing.text).toContain(`${Math.round(DISCOUNTS[days]! * 100)}%`);
    }
  });
});

describe("llms.txt", () => {
  const text = buildLlmsTxt();

  it("starts with the business name and a summary, per the llms.txt format", () => {
    expect(text.startsWith("# Ember Sauna Co.\n\n> ")).toBe(true);
  });

  it("includes booking, contact, area, and FAQ sections", () => {
    expect(text).toContain("https://www.mobilesaunarent.com/book");
    expect(text).toContain("(443) 537-0266");
    expect(text).toContain("Germantown");
    expect(text).toContain("## Frequently asked questions");
    expect(text).toContain("$350 per day");
  });

  it("links only to pages that are in the sitemap", () => {
    const sitemapUrls = new Set(PUBLIC_PAGES.map((page) => absoluteUrl(page.path)));
    const links = [...text.matchAll(/\]\((https:[^)]+)\)/g)].map((match) => match[1]);
    expect(links.length).toBeGreaterThan(5);
    for (const link of links) expect(sitemapUrls.has(link)).toBe(true);
  });
});
