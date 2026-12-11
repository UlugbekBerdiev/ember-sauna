// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HomePricingBand } from "./home-pricing-band";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("HomePricingBand", () => {
  it("renders daily, package, and add-on pricing from shared helpers", () => {
    render(<HomePricingBand />);

    expect(screen.getByRole("heading", { name: /daily rental/i })).toBeTruthy();
    expect(screen.getByText("Monday—Thursday")).toBeTruthy();
    expect(screen.getByText("$350")).toBeTruthy();
    expect(screen.getByText("$400")).toBeTruthy();
    expect(screen.getByText("$450")).toBeTruthy();
    expect(screen.getByText(/2 days 20% off · 3 days 30% off · 4\+ days 40% off/i)).toBeTruthy();

    expect(screen.getByRole("heading", { name: /private sauna sessions/i })).toBeTruthy();
    expect(screen.getAllByText("From $249")).toHaveLength(2);
    expect(screen.getByText("From $299")).toBeTruthy();
    expect(screen.getByText("From $349")).toBeTruthy();
    expect(screen.getByText(/request booking/i)).toBeTruthy();

    expect(screen.getByRole("heading", { name: /self-pickup rental/i })).toBeTruthy();
    expect(screen.getByText("From $179")).toBeTruthy();
    expect(screen.getByText("From $399")).toBeTruthy();
    expect(screen.getByText("From $799")).toBeTruthy();
    expect(screen.getByText(/no automatic booking/i)).toBeTruthy();

    expect(screen.getByRole("heading", { name: /add-ons/i })).toBeTruthy();
    expect(screen.getAllByText("From $25")).toHaveLength(2);
    expect(screen.getByText("From $49")).toBeTruthy();
    expect(screen.getByText("From $75–$100/hr")).toBeTruthy();
    expect(screen.getByText(/delivery is free up to 30 miles from damascus, md/i)).toBeTruthy();
  });
});
