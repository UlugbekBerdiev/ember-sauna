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
        return new Response(JSON.stringify({ stays }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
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

describe("BookingCalendar closed-day overlap", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-12-15T15:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not let Dec 30–31 be selected when Jan 1–2 are held", async () => {
    mockAvailability([
      {
        checkInAt: "2027-01-01T13:00:00.000Z",
        checkOutAt: "2027-01-03T12:00:00.000Z",
      },
    ]);
    renderCalendar();

    await waitFor(() => {
      const dec31 = screen.getByRole("gridcell", { name: /december 31/i });
      expect(dec31).toHaveProperty("disabled", true);
      expect(within(dec31).getByText(/closed/i)).toBeTruthy();
    });

    const dec30 = screen.getByRole("gridcell", { name: /december 30/i });
    expect(dec30).toHaveProperty("disabled", false);
    fireEvent.click(dec30);
    expect(dec30.getAttribute("aria-selected")).toBe("true");

    const dec31 = screen.getByRole("gridcell", { name: /december 31/i });
    fireEvent.click(dec31);
    expect(dec31.getAttribute("aria-selected")).toBe("false");
    expect(dec30.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByLabelText(/check-out time/i)).toBeTruthy();
  });

  it("defaults one-day check-in to 5 PM and checkout two hours earlier", async () => {
    mockAvailability([]);
    renderCalendar();

    await waitFor(() => {
      expect(screen.getByRole("gridcell", { name: /december 20/i })).toHaveProperty("disabled", false);
    });

    fireEvent.click(screen.getByRole("gridcell", { name: /december 20/i }));

    const checkIn = screen.getByLabelText(/check-in time/i) as HTMLSelectElement;
    const checkOut = screen.getByLabelText(/check-out time/i) as HTMLSelectElement;
    expect(checkIn.value).toBe("17:00");
    expect(checkOut.value).toBe("15:00");
    expect([...checkOut.options].map((option) => option.value).filter(Boolean)).toEqual([
      "07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00",
    ]);

    fireEvent.change(checkIn, { target: { value: "16:00" } });
    expect((screen.getByLabelText(/check-out time/i) as HTMLSelectElement).value).toBe("14:00");
    expect(screen.getByRole("button", { name: /continue/i })).toHaveProperty("disabled", false);
  });

  it("still allows an open multi-day range with times and pricing", async () => {
    mockAvailability([]);
    renderCalendar();

    await waitFor(() => {
      expect(vi.mocked(fetch)).toHaveBeenCalled();
      expect(screen.getByRole("gridcell", { name: /december 20/i })).toHaveProperty("disabled", false);
    });

    const dec20 = screen.getByRole("gridcell", { name: /december 20/i });
    const dec21 = screen.getByRole("gridcell", { name: /december 21/i });
    fireEvent.click(dec20);
    fireEvent.click(dec21);

    expect(dec20.getAttribute("aria-selected")).toBe("true");
    expect(dec21.getAttribute("aria-selected")).toBe("true");
    expect((screen.getByLabelText(/check-in time/i) as HTMLSelectElement).value).toBe("17:00");
    expect((screen.getByLabelText(/check-out time/i) as HTMLSelectElement).value).toBe("16:00");

    fireEvent.change(screen.getByLabelText(/check-in time/i), { target: { value: "08:00" } });
    fireEvent.change(screen.getByLabelText(/check-out time/i), { target: { value: "17:00" } });

    // Elapsed stay > 24h bills both selected days.
    expect(screen.getAllByText(/^Sun, Dec 20$/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^Mon, Dec 21$/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/2-day 20% off/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /continue/i })).toHaveProperty("disabled", false);
  });

  it("shows the deposit due today and the balance for the selected stay", async () => {
    mockAvailability([]);
    renderCalendar();

    await waitFor(() => {
      expect(screen.getByRole("gridcell", { name: /december 20/i })).toHaveProperty("disabled", false);
    });
    expect(screen.queryByText(/^Due today/i)).toBeNull();

    fireEvent.click(screen.getByRole("gridcell", { name: /december 20/i }));

    // Sunday rate $450: 30% deposit, rest after setup.
    expect(screen.getByText(/^Due today$/i)).toBeTruthy();
    expect(screen.getByText("30% deposit")).toBeTruthy();
    expect(screen.getByText("$135.00")).toBeTruthy();
    expect(screen.getByText("$315.00")).toBeTruthy();
  });

  it("blocks dragging a range through a booked day", async () => {
    mockAvailability([
      {
        checkInAt: "2026-12-18T13:00:00.000Z",
        checkOutAt: "2026-12-19T12:00:00.000Z",
      },
    ]);
    renderCalendar();

    await waitFor(() => {
      const booked = screen.getByRole("gridcell", { name: /december 18/i });
      expect(booked).toHaveProperty("disabled", true);
      expect(within(booked).getByText(/booked/i)).toBeTruthy();
    });

    const start = screen.getByRole("gridcell", { name: /december 16/i });
    expect(start).toHaveProperty("disabled", false);
    fireEvent.click(start);
    expect(start.getAttribute("aria-selected")).toBe("true");

    fireEvent.click(screen.getByRole("gridcell", { name: /december 20/i }));

    expect(screen.getByRole("gridcell", { name: /december 18/i }).getAttribute("aria-selected")).toBe("false");
    expect(screen.getByRole("gridcell", { name: /december 20/i }).getAttribute("aria-selected")).toBe("false");
    expect(start.getAttribute("aria-selected")).toBe("true");
  });
});
