import { describe, expect, it } from "vitest";
import { classifyResendFailure } from "./resend-failure";

describe("classifyResendFailure", () => {
  it("detects unverified from-domain errors", () => {
    expect(
      classifyResendFailure({
        name: "validation_error",
        statusCode: 403,
        message: "The mobilesaunarent.com domain is not verified. Please, add and verify your domain.",
      }),
    ).toBe("domain_not_verified");
  });

  it("detects Resend testing-recipient restriction", () => {
    expect(
      classifyResendFailure({
        name: "validation_error",
        statusCode: 403,
        message:
          "You can only send testing emails to your own email address (you@example.com). To send emails to other recipients, please verify a domain at resend.com/domains.",
      }),
    ).toBe("testing_recipient_only");
  });

  it("detects invalid API keys", () => {
    expect(
      classifyResendFailure({
        name: "validation_error",
        statusCode: 401,
        message: "API key is invalid",
      }),
    ).toBe("invalid_api_key");
  });

  it("falls back to send_failed", () => {
    expect(classifyResendFailure({ message: "temporary upstream issue" })).toBe("send_failed");
  });
});
