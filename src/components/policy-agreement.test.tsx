// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PolicyAgreement } from "./policy-agreement";

afterEach(() => {
  cleanup();
});

describe("PolicyAgreement", () => {
  it("links the rental policy in a new tab and reports checkbox changes", () => {
    const onChange = vi.fn();
    render(<PolicyAgreement checked={false} onChange={onChange} />);

    const link = screen.getByRole("link", { name: /rental policy/i });
    expect(link.getAttribute("href")).toBe("/policy");
    expect(link.getAttribute("target")).toBe("_blank");

    fireEvent.click(screen.getByRole("checkbox"));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("shows a validation message when provided", () => {
    render(
      <PolicyAgreement
        checked={false}
        onChange={() => {}}
        error="Please agree to the Rental Policy before continuing."
      />,
    );
    expect(screen.getByRole("alert").textContent).toMatch(/agree to the rental policy/i);
  });
});
