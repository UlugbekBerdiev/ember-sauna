// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ServiceAreaLinks } from "./service-area-links";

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

describe("ServiceAreaLinks", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders green region buttons that deep-link to the service area page", () => {
    render(<ServiceAreaLinks />);

    const links = screen.getAllByRole("link").map((link) => ({
      label: link.getAttribute("aria-label"),
      href: link.getAttribute("href"),
    }));

    expect(links).toEqual([
      { label: "Maryland service area", href: "/service-area#md" },
      { label: "Virginia service area", href: "/service-area#va" },
      { label: "West Virginia service area", href: "/service-area#wv" },
      { label: "Washington, D.C. service area", href: "/service-area#dc" },
    ]);
  });
});
