// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DailyPricing } from "./daily-pricing";

describe("DailyPricing", () => {
  afterEach(cleanup);

  it("shows the daily rates and discounted stay totals only", () => {
    const { container } = render(<DailyPricing />);
    const text = container.textContent ?? "";

    expect(screen.getByRole("heading", { name: /daily rates/i })).toBeTruthy();
    for (const price of ["$350", "$400", "$450", "$720", "$910", "$990"]) {
      expect(screen.getByText(price)).toBeTruthy();
    }
    expect(text).not.toMatch(/self-pickup|add-on|private sauna|\/hr/i);
  });
});
