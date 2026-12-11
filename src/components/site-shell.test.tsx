// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Header } from "./site-shell";

vi.mock("@/lib/site-contact", () => ({
  INSTAGRAM: { href: "https://instagram.com/test", handle: "@test" },
  PUBLIC_PHONE: { href: "tel:+10000000000", display: "(000) 000-0000", digits: "0000000000" },
  PUBLIC_SMS: { href: "sms:0000000000" },
  SERVICE_AREA_COPY: "Test area",
  SERVICE_AREA_PATH: "/service-area",
}));

vi.mock("next/image", () => ({
  default: (props: { alt: string }) => <img alt={props.alt} />,
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    onClick,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
    onClick?: () => void;
  }) => (
    <a href={href} onClick={onClick} {...rest}>
      {children}
    </a>
  ),
}));

function getNav() {
  return screen.getByRole("navigation", { name: /primary/i });
}

function openMenu() {
  fireEvent.click(screen.getByRole("button", { name: /toggle navigation/i }));
  expect(getNav().className).toContain("open");
}

describe("Header mobile menu", () => {
  afterEach(() => {
    cleanup();
  });

  it("closes when the backdrop is clicked", () => {
    render(<Header />);
    openMenu();
    const backdrop = document.querySelector(".nav-backdrop");
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop! as Element);
    expect(getNav().className).not.toContain("open");
    expect(document.querySelector(".nav-backdrop")).toBeNull();
  });

  it("closes on Escape and restores focus to the menu button", () => {
    render(<Header />);
    const menuButton = screen.getByRole("button", { name: /toggle navigation/i });
    openMenu();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(getNav().className).not.toContain("open");
    expect(document.activeElement).toBe(menuButton);
  });

  it("closes when a navigation link is clicked", () => {
    render(<Header />);
    openMenu();
    fireEvent.click(screen.getByRole("link", { name: /^pricing$/i }));
    expect(getNav().className).not.toContain("open");
  });
});