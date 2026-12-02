// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InviteAgreementForm } from "./invite-agreement-form";

const refresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("InviteAgreementForm", () => {
  it("blocks accept until checked, then posts acceptance", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ accepted: true }),
    }));
    vi.stubGlobal("fetch", fetchMock);

    render(<InviteAgreementForm token="abcd1234abcd1234abcd1234abcd1234" />);
    const accept = screen.getByRole("button", { name: /accept agreement/i });
    expect(accept).toHaveProperty("disabled", true);

    fireEvent.click(screen.getByRole("checkbox"));
    expect(accept).toHaveProperty("disabled", false);
    fireEvent.click(accept);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    const call = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(call[1]?.body))).toMatchObject({
      token: "abcd1234abcd1234abcd1234abcd1234",
      agreementAccepted: true,
    });
    expect(refresh).toHaveBeenCalled();
  });
});
