// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HomePricingBand } from "./home-pricing-band";

describe("HomePricingBand", () => {
  it("renders daily, package, and add-on pricing from shared helpers", () => {
    render(<HomePricingBand />);

    expect(screen.getByRole("heading", { name: /daily rental/i })).toBeTruthy();
    expect(screen.getByText("Monday—Thursday")).toBeTruthy();
    expect(screen.getByText("$350.00")).toBeTruthy();
    expect(screen.getByText("$400.00")).toBeTruthy();
    expect(screen.getByText("$450.00")).toBeTruthy();
    expect(screen.getByText(/2 days 20% off · 3 days 30% off · 4\+ days 40% off/i)).toBeTruthy();

    expect(screen.getByRole("heading", { name: /private sauna sessions/i })).toBeTruthy();
    expect(screen.getAllByText("From")).toHaveLength(11);
    expect(screen.getAllByText("$249.00")).toHaveLength(2);
    expect(screen.getByText("$299.00")).toBeTruthy();
    expect(screen.getByText("$349.00")).toBeTruthy();
    expect(screen.getByText(/request booking/i)).toBeTruthy();

    expect(screen.getByRole("heading", { name: /self-pickup rental/i })).toBeTruthy();
    expect(screen.getByText("$179.00")).toBeTruthy();
    expect(screen.getByText("$399.00")).toBeTruthy();
    expect(screen.getByText("$799.00")).toBeTruthy();
    expect(screen.getByText(/no automatic booking/i)).toBeTruthy();

    expect(screen.getByRole("heading", { name: /add-ons/i })).toBeTruthy();
    expect(screen.getAllByText("$25.00")).toHaveLength(2);
    expect(screen.getByText("$49.00")).toBeTruthy();
    expect(screen.getByText("$75–$100/hr")).toBeTruthy();
    expect(document.querySelectorAll(".home-pricing-from")).toHaveLength(11);
    expect(
      screen.getByText(/delivery is free up to 30 miles from damascus, md\. beyond 30 miles, a \$2 per mile one-way fee applies\./i),
    ).toBeTruthy();
  });
});
