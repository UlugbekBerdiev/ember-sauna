import { describe, expect, it } from "vitest";
import {
  classifyPaidFailure,
  finalizeOrRefund,
  refundedMessage,
  type RescueDeps,
  type RescueDraft,
} from "./paid-checkout-rescue";

class CodedError extends Error {
  constructor(readonly code: string, message = code) {
    super(message);
  }
}

const draft: RescueDraft = { email: "a@b.co", firstName: "Ann", lastName: "Lee", phone: "4435550123", dates: ["2027-01-12"] };

function makeDeps(overrides: Partial<RescueDeps> = {}) {
  const calls = { refund: 0, notified: 0, alerts: [] as string[] };
  const deps: RescueDeps = {
    finalize: async () => ({ reference: "ES123456" }),
    readDraft: async () => draft,
    refund: async () => { calls.refund += 1; return true; },
    notifyRefunded: async () => { calls.notified += 1; },
    alertOwner: async (message) => { calls.alerts.push(message); },
    ...overrides,
  };
  return { deps, calls };
}

async function failure(run: () => Promise<unknown>) {
  try {
    await run();
  } catch (error) {
    return error as Error;
  }
  return null;
}

describe("classifyPaidFailure", () => {
  it("sorts failures into refund, alert and retry", () => {
    expect(classifyPaidFailure(new CodedError("dates"))).toBe("refund");
    expect(classifyPaidFailure(new CodedError("used"))).toBe("refund");
    expect(classifyPaidFailure(new CodedError("expired"))).toBe("refund");
    expect(classifyPaidFailure(new CodedError("balance"))).toBe("alert");
    expect(classifyPaidFailure(new CodedError("missing"))).toBe("alert");
    expect(classifyPaidFailure(new CodedError("23505"))).toBe("retry");
    expect(classifyPaidFailure(new Error("connection refused"))).toBe("retry");
    expect(classifyPaidFailure("oops")).toBe("retry");
  });
});

describe("finalizeOrRefund", () => {
  it("returns the booking and never refunds when saving works", async () => {
    const { deps, calls } = makeDeps();
    const outcome = await finalizeOrRefund("pi_1", 10500, deps);
    expect(outcome).toEqual({ status: "booked", reference: "ES123456" });
    expect(calls.refund).toBe(0);
  });

  it("refunds automatically and tells the customer and owner when the dates were taken", async () => {
    const { deps, calls } = makeDeps({ finalize: async () => { throw new CodedError("dates", "Choose dates that are still available."); } });
    const outcome = await finalizeOrRefund("pi_1", 10500, deps);
    expect(outcome.status).toBe("refunded");
    expect(outcome).toMatchObject({ code: "dates", message: refundedMessage("dates") });
    expect(calls.refund).toBe(1);
    expect(calls.notified).toBe(1);
  });

  it("does not notify again when the refund already existed", async () => {
    const { deps, calls } = makeDeps({
      finalize: async () => { throw new CodedError("used"); },
      refund: async () => false,
    });
    const outcome = await finalizeOrRefund("pi_1", 10500, deps);
    expect(outcome.status).toBe("refunded");
    expect(calls.notified).toBe(0);
  });

  it("never refunds a payment that has no saved checkout", async () => {
    const { deps, calls } = makeDeps({
      finalize: async () => { throw new CodedError("dates"); },
      readDraft: async () => null,
    });
    const error = await failure(() => finalizeOrRefund("pi_1", 10500, deps));
    expect(error === null).toBe(false);
    expect(calls.refund).toBe(0);
    expect(calls.alerts).toHaveLength(1);
  });

  it("alerts the owner and rethrows when amounts do not match", async () => {
    const { deps, calls } = makeDeps({ finalize: async () => { throw new CodedError("balance"); } });
    const error = await failure(() => finalizeOrRefund("pi_1", 10500, deps));
    expect((error as CodedError).code).toBe("balance");
    expect(calls.refund).toBe(0);
    expect(calls.alerts).toHaveLength(1);
    expect(calls.alerts[0]).toMatch(/pi_1/);
  });

  it("rethrows temporary failures so Stripe retries, without refunding", async () => {
    const { deps, calls } = makeDeps({ finalize: async () => { throw new Error("database unavailable"); } });
    const error = await failure(() => finalizeOrRefund("pi_1", 10500, deps));
    expect(error?.message).toBe("database unavailable");
    expect(calls.refund).toBe(0);
    expect(calls.alerts).toHaveLength(0);
  });

  it("alerts the owner loudly when the automatic refund itself fails", async () => {
    const { deps, calls } = makeDeps({
      finalize: async () => { throw new CodedError("dates"); },
      refund: async () => { throw new Error("stripe down"); },
    });
    const error = await failure(() => finalizeOrRefund("pi_1", 10500, deps));
    expect(error?.message).toBe("stripe down");
    expect(calls.alerts).toHaveLength(1);
    expect(calls.alerts[0]).toMatch(/REFUND FAILED/);
  });

  it("still refunds when a notification fails", async () => {
    const { deps } = makeDeps({
      finalize: async () => { throw new CodedError("dates"); },
      notifyRefunded: async () => { throw new Error("email down"); },
    });
    const outcome = await finalizeOrRefund("pi_1", 10500, deps);
    expect(outcome.status).toBe("refunded");
  });
});
