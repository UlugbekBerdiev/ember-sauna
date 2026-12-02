// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SaunaLoadingOverlay } from "./sauna-loading-overlay";

afterEach(() => {
  cleanup();
});

describe("SaunaLoadingOverlay", () => {
  it("renders nothing when closed", () => {
    const { container } = render(<SaunaLoadingOverlay open={false} message="Checking availability" />);
    expect(container.innerHTML).toBe("");
  });

  it("centers the sauna GIF loader when open", () => {
    render(<SaunaLoadingOverlay open message="Checking availability" />);
    const status = screen.getByRole("status");
    expect(status.className).toContain("sauna-loading-overlay");
    expect(screen.getByText(/checking availability/i)).toBeTruthy();
    const image = status.querySelector("img.sauna-loading-gif") as HTMLImageElement | null;
    expect(image?.getAttribute("src")).toBe("/pay-loading-sauna.gif");
    expect(image?.getAttribute("width")).toBe("111");
    expect(image?.getAttribute("height")).toBe("95");
  });
});
