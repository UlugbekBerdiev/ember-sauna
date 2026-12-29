// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BookingCalendar } from "./booking-calendar";
import { BookingProvider } from "@/lib/booking-store";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

function mockAvailability(stays: Array<{ checkInAt: string; checkOutAt: string }>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/availability")) {
        return new Response(JSON.stringify({ stays }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url.includes("/api/checkout/config")) {
        return new Response(JSON.stringify({ depositPercent: 30 }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("not found", { status: 404 });
    }),
  );
}

function renderCalendar() {
  return render(
    <BookingProvider>
      <BookingCalendar />
    </BookingProvider>,
  );
}

describe("BookingCalendar 24-hour days", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-12-15T15:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows booked days red and the day before a booking as check-out only", async () => {
    mockAvailability([{ checkInAt: "2026-12-22T13:00:00.000Z", checkOutAt: "2026-12-24T12:00:00.000Z" }]);
    renderCalendar();

    await waitFor(() => {
      const booked = screen.getByRole("gridcell", { name: /december 22/i });
      expect(booked).toHaveProperty("disabled", true);
      expect(within(booked).getByText(/booked/i)).toBeTruthy();
    });
    const before = screen.getByRole("gridcell", { name: /december 21/i });
    expect(before).toHaveProperty("disabled", true);
    expect(within(before).getByText(/out only/i)).toBeTruthy();
    const after = screen.getByRole("gridcell", { name: /december 24/i });
    expect(after).toHaveProperty("disabled", false);
    expect(within(after).getByText(/from 11am/i)).toBeTruthy();
  });

  it("books one day with a 4 PM check-in, a noon check-out and the deposit", async () => {
    mockAvailability([]);
    renderCalendar();

    await waitFor(() => {
      expect(screen.getByRole("gridcell", { name: /december 20/i })).toHaveProperty("disabled", false);
    });
    fireEvent.click(screen.getByRole("gridcell", { name: /december 20/i }));

    const start = screen.getByLabelText(/check-in time/i) as HTMLSelectElement;
    expect(start.value).toBe("16:00");
    expect(screen.getByText(/1 day · 20 hours/i)).toBeTruthy();
    expect(screen.getByText(/^Due today$/i)).toBeTruthy();
    expect(screen.getByText("$135.00")).toBeTruthy();
    expect(screen.getByRole("button", { name: /continue/i })).toHaveProperty("disabled", false);
  });

  it("extends to a later check-out day and prices each 24 hours", async () => {
    mockAvailability([]);
    renderCalendar();

    await waitFor(() => {
      expect(screen.getByRole("gridcell", { name: /december 20/i })).toHaveProperty("disabled", false);
    });
    fireEvent.click(screen.getByRole("gridcell", { name: /december 20/i }));
    fireEvent.click(screen.getByRole("gridcell", { name: /december 22/i }));

    expect(screen.getByText(/2 days · 44 hours/i)).toBeTruthy();
    expect(screen.getByText(/2-day 20% off/i)).toBeTruthy();
    expect(screen.getByRole("gridcell", { name: /december 22/i }).getAttribute("aria-selected")).toBe("true");
  });

  it("will not extend a stay into the next booking", async () => {
    mockAvailability([{ checkInAt: "2026-12-23T13:00:00.000Z", checkOutAt: "2026-12-24T12:00:00.000Z" }]);
    renderCalendar();

    await waitFor(() => {
      expect(screen.getByRole("gridcell", { name: /december 22/i })).toHaveProperty("disabled", true);
    });
    fireEvent.click(screen.getByRole("gridcell", { name: /december 20/i }));
    // A 3-day stay from the 20th would end on the 23rd at the same hour, inside the booking.
    fireEvent.click(screen.getByRole("gridcell", { name: /december 23/i }));
    expect(screen.getByRole("gridcell", { name: /december 21/i }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("gridcell", { name: /december 23/i }).getAttribute("aria-selected")).toBe("false");
  });
});
