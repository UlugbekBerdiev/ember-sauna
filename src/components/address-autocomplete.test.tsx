// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AddressAutocomplete } from "./address-autocomplete";

describe("AddressAutocomplete", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("requires choosing a suggestion and clears selection after edits", async () => {
    const onSelect = vi.fn();
    const onClear = vi.fn();
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        suggestions: [{ placeId: "ChIJTestPlaceId0001", label: "21401 Stringtown Rd, Clarksburg, MD" }],
      }),
    } as Response);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        address: {
          placeId: "ChIJTestPlaceId0001",
          label: "21401 Stringtown Rd, Clarksburg, MD 20871, USA",
          address: "21401 Stringtown Road",
          city: "Clarksburg",
          state: "MD",
          zip: "20871",
        },
      }),
    } as Response);

    const { rerender } = render(
      <AddressAutocomplete zip="20871" value={null} onSelect={onSelect} onClear={onClear} />,
    );

    fireEvent.change(screen.getByLabelText(/delivery address/i), {
      target: { value: "21401 Stringtown" },
    });

    const suggestion = await screen.findByRole("option", { name: /21401 Stringtown Rd/i });
    fireEvent.click(suggestion);

    await waitFor(() => expect(onSelect).toHaveBeenCalledWith({
      placeId: "ChIJTestPlaceId0001",
      label: "21401 Stringtown Rd, Clarksburg, MD 20871, USA",
      address: "21401 Stringtown Road",
      city: "Clarksburg",
      state: "MD",
      zip: "20871",
    }));

    rerender(
      <AddressAutocomplete
        zip="20871"
        value={{
          placeId: "ChIJTestPlaceId0001",
          label: "21401 Stringtown Rd, Clarksburg, MD 20871, USA",
          address: "21401 Stringtown Road",
          city: "Clarksburg",
          state: "MD",
          zip: "20871",
        }}
        onSelect={onSelect}
        onClear={onClear}
      />,
    );

    fireEvent.change(screen.getByLabelText(/delivery address/i), {
      target: { value: "21401 Stringtown Rd edited" },
    });
    expect(onClear).toHaveBeenCalled();
  });
});
