import { describe, expect, it } from "vitest";
import { hasAcceptedPolicy, POLICY_REQUIRED_MESSAGE } from "@/lib/policy-acceptance";

describe("hasAcceptedPolicy", () => {
  it("requires an explicit true boolean", () => {
    expect(hasAcceptedPolicy({ policyAccepted: true })).toBe(true);
    expect(hasAcceptedPolicy({})).toBe(false);
    expect(hasAcceptedPolicy({ policyAccepted: false })).toBe(false);
    expect(hasAcceptedPolicy({ policyAccepted: "true" })).toBe(false);
  });

  it("exposes the shared validation copy", () => {
    expect(POLICY_REQUIRED_MESSAGE).toMatch(/rental policy/i);
  });
});
