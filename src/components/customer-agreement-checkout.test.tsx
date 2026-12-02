// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CustomerAgreementCheckout } from "./customer-agreement-checkout";
import { AGREEMENT_CHECKBOX_LABEL, AGREEMENT_REQUIRED_MESSAGE } from "@/lib/customer-agreement";

afterEach(() => {
  cleanup();
});

describe("CustomerAgreementCheckout", () => {
  it("renders the agreement section and opens the full document modal", () => {
    const onChange = vi.fn();
    render(<CustomerAgreementCheckout checked={false} onChange={onChange} />);

    expect(screen.getByRole("heading", { name: /customer agreement & safety waiver/i })).toBeTruthy();
    expect(screen.getByText(/before completing your reservation/i)).toBeTruthy();

    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toHaveProperty("checked", false);
    expect(screen.getByText(AGREEMENT_CHECKBOX_LABEL)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /review customer agreement/i }));
    // jsdom may not fully implement <dialog>.showModal; the document body still renders.
    expect(screen.getAllByText(/assumption of risk/i).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /open full page/i }).getAttribute("href")).toBe("/agreement");

    fireEvent.click(checkbox);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("shows the blocked-payment validation message", () => {
    render(
      <CustomerAgreementCheckout
        checked={false}
        onChange={() => {}}
        error={AGREEMENT_REQUIRED_MESSAGE}
      />,
    );
    expect(screen.getByRole("alert").textContent).toBe(AGREEMENT_REQUIRED_MESSAGE);
  });
});
