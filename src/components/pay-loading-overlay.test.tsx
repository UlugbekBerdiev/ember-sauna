// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PayLoadingOverlay } from "./pay-loading-overlay";

afterEach(() => {
  cleanup();
});

describe("PayLoadingOverlay", () => {
  it("renders nothing when closed", () => {
    const { container } = render(<PayLoadingOverlay open={false} />);
    expect(container.innerHTML).toBe("");
  });

  it("centers the sauna GIF loader when open", () => {
    render(<PayLoadingOverlay open />);
    const status = screen.getByRole("status");
    expect(status.className).toContain("pay-loading-overlay");
    expect(screen.getByText(/confirming your payment/i)).toBeTruthy();
    const image = status.querySelector("img.pay-loading-gif") as HTMLImageElement | null;
    expect(image?.getAttribute("src")).toBe("/pay-loading-sauna.gif");
  });
});
