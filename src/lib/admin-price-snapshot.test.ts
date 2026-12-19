import { describe, expect, it } from "vitest";
import {
  formatAdminPriceSnapshotDate,
  normalizeAdminPriceSnapshot,
} from "@/lib/admin-price-snapshot";

describe("normalizeAdminPriceSnapshot", () => {
  it("returns empty for null / non-arrays (avoids .map crash)", () => {
    expect(normalizeAdminPriceSnapshot(null)).toEqual([]);
    expect(normalizeAdminPriceSnapshot(undefined)).toEqual([]);
    expect(normalizeAdminPriceSnapshot({})).toEqual([]);
    expect(normalizeAdminPriceSnapshot("[]")).toEqual([]);
  });

  it("keeps valid lines and drops invalid ones", () => {
    expect(
      normalizeAdminPriceSnapshot([
        { date: "2026-12-20", amountCents: 35000 },
        { date: "bad", amountCents: 100 },
        { date: "2026-12-21", amountCents: "not-a-number" },
        null,
        { date: "2026-12-22", amountCents: 12000 },
      ]),
    ).toEqual([
      { date: "2026-12-20", amountCents: 35000 },
      { date: "2026-12-22", amountCents: 12000 },
    ]);
  });
});

describe("formatAdminPriceSnapshotDate", () => {
  it("formats a valid YYYY-MM-DD without throwing", () => {
    expect(formatAdminPriceSnapshotDate("2026-12-20")).toMatch(/Dec/);
  });

  it("falls back for garbage input instead of RangeError", () => {
    expect(formatAdminPriceSnapshotDate("not-a-date")).toBe("not-a-date");
  });
});
