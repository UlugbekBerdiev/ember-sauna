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

  it("renders one green service-area button linking to /service-area", () => {
    render(<ServiceAreaLinks />);

    const link = screen.getByRole("link", { name: "Service - MD VA DC WV" });
    expect(link.getAttribute("href")).toBe("/service-area");
  });
});
