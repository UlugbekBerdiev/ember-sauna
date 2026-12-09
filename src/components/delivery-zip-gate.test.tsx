// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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
  updateBooking.mockReset();
});

describe("DeliveryZipGate", () => {
  it("checks delivery immediately without a loading overlay", () => {
    render(<DeliveryZipGate />);

    fireEvent.change(screen.getByLabelText(/delivery zip code/i), { target: { value: "20874" } });
    fireEvent.click(screen.getByRole("button", { name: /check delivery for my zip/i }));

    expect(screen.queryByRole("status")).toBeNull();
    expect(updateBooking).toHaveBeenCalledWith({ zip: "20874" });
    expect(screen.getByText(/delivery is available/i)).toBeTruthy();
  });

  it("keeps the optional check visible and shows outside-area messaging without gating dates", () => {
    render(<DeliveryZipGate />);

    expect(screen.getByRole("heading", { name: /check delivery for your zip/i })).toBeTruthy();
    expect(screen.queryByLabelText(/booking dates locked/i)).toBeNull();

    fireEvent.change(screen.getByLabelText(/delivery zip code/i), { target: { value: "99999" } });
    fireEvent.click(screen.getByRole("button", { name: /check delivery for my zip/i }));

    expect(updateBooking).toHaveBeenCalledWith({ zip: "" });
    expect(screen.getByText(/outside our standard delivery area/i)).toBeTruthy();
    expect(screen.queryByLabelText(/booking dates locked/i)).toBeNull();
  });
});
