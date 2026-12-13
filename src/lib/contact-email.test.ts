import { describe, expect, it, vi } from "vitest";
import {
  contactMessageText,
  normalizeContactMessage,
  sendContactMessage,
} from "./contact-email";
import type { ResendMailer } from "./booking-email";

describe("contact emails", () => {
  it("normalizes and validates contact form fields", () => {
    expect(
      normalizeContactMessage({
        name: " Ada Ember ",
        email: " Ada@Example.COM ",
        phone: "301-555-0100",
        message: " Looking for a weekend rental. ",
      }),
    ).toEqual({
      name: "Ada Ember",
      email: "ada@example.com",
      phone: "301-555-0100",
      message: "Looking for a weekend rental.",
    });
    expect(normalizeContactMessage({ name: "", email: "bad", message: "" })).toBeNull();
  });

  it("includes reply guidance in plain text", () => {
    const text = contactMessageText({
      name: "Ada Ember",
      email: "ada@example.com",
      phone: "",
      message: "Can you deliver to Germantown?",
    });
    expect(text).toContain("Ada Ember");
    expect(text).toContain("Reply directly to ada@example.com");
  });

  it("sends to BOOKING_NOTIFY_EMAIL with customer replyTo", async () => {
    const send = vi.fn(async () => ({ data: { id: "email_123" }, error: null }));
    const mailer: ResendMailer = { emails: { send } };

    const result = await sendContactMessage(
      {
        name: "Ada Ember",
        email: "ada@example.com",
        phone: "301-555-0100",
        message: "Can you deliver Saturday?",
      },
      {
        env: {
          RESEND_API_KEY: "re_test",
          RESEND_FROM_EMAIL: "Ember Sauna Co. <bookings@mobilesaunarent.com>",
          BOOKING_NOTIFY_EMAIL: "owner@ember.test",
        },
        mailer,
      },
    );

    expect(result).toEqual({ sent: true, fromDomain: "mobilesaunarent.com" });
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "owner@ember.test",
        replyTo: "ada@example.com",
        from: "Ember Sauna Co. <bookings@mobilesaunarent.com>",
        subject: "Contact form: Ada Ember",
      }),
    );
  });

  it("skips when Resend is not configured", async () => {
    const result = await sendContactMessage(
      {
        name: "Ada Ember",
        email: "ada@example.com",
        message: "Hello",
      },
      { env: {} },
    );
    expect(result).toEqual({ sent: false, skipped: "unconfigured", fromDomain: null });
  });

  it("skips when owner notify email is missing or invalid", async () => {
    const result = await sendContactMessage(
      {
        name: "Ada Ember",
        email: "ada@example.com",
        message: "Hello",
      },
      {
        env: {
          RESEND_API_KEY: "re_test",
          RESEND_FROM_EMAIL: "Ember Sauna Co. <bookings@mobilesaunarent.com>",
          BOOKING_NOTIFY_EMAIL: "not-an-email",
        },
      },
    );
    expect(result).toEqual({
      sent: false,
      skipped: "missing_recipient",
      fromDomain: "mobilesaunarent.com",
    });
  });

  it("classifies Resend domain verification failures", async () => {
    const send = vi.fn(async () => ({
      data: null,
      error: {
        name: "validation_error",
        statusCode: 403,
        message: "The mobilesaunarent.com domain is not verified. Please, add and verify your domain.",
      },
    }));
    const mailer: ResendMailer = { emails: { send } };

    const result = await sendContactMessage(
      {
        name: "Ada Ember",
        email: "ada@example.com",
        message: "Hello",
      },
      {
        env: {
          RESEND_API_KEY: "re_test",
          RESEND_FROM_EMAIL: "Ember Sauna Co. <bookings@mobilesaunarent.com>",
          BOOKING_NOTIFY_EMAIL: "Owner <owner@ember.test>",
        },
        mailer,
      },
    );

    expect(result.sent).toBe(false);
    expect(result.reason).toBe("domain_not_verified");
    expect(result.fromDomain).toBe("mobilesaunarent.com");
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "owner@ember.test",
        replyTo: "ada@example.com",
      }),
    );
  });
});
