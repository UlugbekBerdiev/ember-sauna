// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const updateBooking = vi.fn();

vi.mock("@/lib/booking-store", () => ({
  useBooking: () => ({
    booking: {
      dates: [],
      checkInTime: "",
      checkOutTime: "",
      checkInAt: "",
      checkOutAt: "",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      state: "",
      zip: "",
      notes: "",
    },
    updateBooking,
  }),
}));

vi.mock("@/lib/site-contact", () => ({
  PUBLIC_PHONE: { href: "tel:+10000000000", display: "(000) 000-0000", digits: "0000000000" },
  SERVICE_AREA_COPY: "Test area",
}));

import { DeliveryZipGate } from "./delivery-zip-gate";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  updateBooking.mockReset();
});

describe("DeliveryZipGate", () => {
  it("shows the sauna loader for ~3s when checking delivery", async () => {
    render(<DeliveryZipGate />);

    fireEvent.change(screen.getByLabelText(/delivery zip code/i), { target: { value: "20874" } });
    vi.useFakeTimers();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /check delivery for my zip/i }));
    });

    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.getByText(/checking delivery/i)).toBeTruthy();
    expect(updateBooking).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2999);
    });
    expect(updateBooking).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(updateBooking).toHaveBeenCalledWith({ zip: "20874" });
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByText(/delivery is available/i)).toBeTruthy();
  });

  it("keeps the optional check visible and shows outside-area messaging without gating dates", async () => {
    render(<DeliveryZipGate />);

    expect(screen.getByRole("heading", { name: /check delivery for your zip/i })).toBeTruthy();
    expect(screen.queryByLabelText(/booking dates locked/i)).toBeNull();

    fireEvent.change(screen.getByLabelText(/delivery zip code/i), { target: { value: "99999" } });
    vi.useFakeTimers();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /check delivery for my zip/i }));
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });

    expect(updateBooking).toHaveBeenCalledWith({ zip: "" });
    expect(screen.getByText(/outside our standard delivery area/i)).toBeTruthy();
    expect(screen.queryByLabelText(/booking dates locked/i)).toBeNull();
  });
});
