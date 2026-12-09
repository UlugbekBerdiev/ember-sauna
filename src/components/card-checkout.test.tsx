// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
const confirmPayment = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@stripe/stripe-js", () => ({
  loadStripe: vi.fn(async () => ({})),
}));

vi.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  PaymentElement: () => <div data-testid="payment-element" />,
  useStripe: () => ({ confirmPayment }),
  useElements: () => ({}),
}));

const booking = {
  dates: ["2040-06-10"],
  checkInTime: "10:00",
  checkOutTime: "09:00",
  checkInAt: "2040-06-10T10:00:00.000Z",
  checkOutAt: "2040-06-11T09:00:00.000Z",
  firstName: "Ada",
  lastName: "Lovelace",
  email: "ada@example.com",
  phone: "4435550100",
  address: "1 Main St",
  city: "Germantown",
  state: "MD",
  zip: "20874",
  notes: "",
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

beforeEach(() => {
  push.mockReset();
  confirmPayment.mockReset();
  vi.stubEnv("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", "pk_test_ember");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/checkout/payment-intent")) {
        return {
          ok: true,
          json: async () => ({ clientSecret: "cs_test_secret" }),
        };
      }
      if (url.includes("/api/checkout/complete")) {
        return {
          ok: true,
          json: async () => ({ reference: "ES-2040-001" }),
        };
      }
      return { ok: false, json: async () => ({}) };
    }),
  );
});

async function renderCheckout(agreementAccepted = true) {
  vi.resetModules();
  const { CardCheckout } = await import("./card-checkout");
  return render(
    <CardCheckout
      booking={booking}
      code=""
      amountCents={35000}
      agreementAccepted={agreementAccepted}
    />,
  );
}

describe("CardCheckout agreement gate", () => {
  it("disables pay until the customer agreement is accepted", async () => {
    const onAgreementBlocked = vi.fn();
    vi.resetModules();
    const { CardCheckout } = await import("./card-checkout");
    render(
      <CardCheckout
        booking={booking}
        code=""
        amountCents={35000}
        agreementAccepted={false}
        onAgreementBlocked={onAgreementBlocked}
      />,
    );

    const pay = screen.getByRole("button", { name: /pay \$350/i });
    expect(pay).toHaveProperty("disabled", true);
    fireEvent.click(pay.parentElement!);
    expect(onAgreementBlocked).toHaveBeenCalled();
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });

  it("sends agreementAccepted when starting payment", async () => {
    await renderCheckout(true);
    fireEvent.click(screen.getByRole("button", { name: /pay \$350/i }));

    await waitFor(() => {
      expect(vi.mocked(fetch)).toHaveBeenCalled();
    });
    const [, init] = vi.mocked(fetch).mock.calls[0]!;
    expect(JSON.parse(String(init?.body))).toMatchObject({ agreementAccepted: true });
  });
});

describe("CardCheckout pay confirmation", () => {
  it("opens confirmation as soon as payment completes", async () => {
    confirmPayment.mockResolvedValue({
      paymentIntent: { id: "pi_test_123" },
    });

    await renderCheckout();
    fireEvent.click(screen.getByRole("button", { name: /pay \$350/i }));

    await waitFor(() => {
      expect(screen.getByTestId("payment-element")).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: /pay and confirm booking/i }));

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/book/confirmation?reference=ES-2040-001");
    });
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows an error when payment fails", async () => {
    confirmPayment.mockResolvedValue({
      error: { message: "Your card was declined." },
    });

    await renderCheckout();
    fireEvent.click(screen.getByRole("button", { name: /pay \$350/i }));
    await waitFor(() => {
      expect(screen.getByTestId("payment-element")).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: /pay and confirm booking/i }));

    await waitFor(() => {
      expect(screen.getByText(/your card was declined/i)).toBeTruthy();
    });
    expect(screen.queryByRole("status")).toBeNull();
    expect(push).not.toHaveBeenCalled();
  });
});
