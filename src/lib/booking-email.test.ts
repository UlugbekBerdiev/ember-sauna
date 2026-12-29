import { describe, expect, it, vi } from "vitest";
import {
  bookingEmailHtml,
  bookingEmailSubjects,
  bookingEmailText,
  formatEmailWallTime,
  notifyBookingCreated,
  notifyBookingSubmitted,
  resolveFromEmail,
  resolveOwnerNotifyEmail,
  sendBookingEmail,
  type ResendMailer,
} from "./booking-email";

const payload = {
  reference: "ES106EDD",
  customerName: "Ada Ember",
  customerEmail: "ada@example.com",
  phone: "301-555-0100",
  checkInAt: "2026-11-15T17:00:00",
  checkOutAt: "2026-11-16T16:00:00",
  address: "26100 Ridge Rd, Damascus, MD 20872",
  totalCents: 35000,
  paymentStatus: "PAID",
  statusLabel: "Pending review",
};

describe("booking emails", () => {
  it("formats wall-clock rental times for email copy", () => {
    expect(formatEmailWallTime(payload.checkInAt)).toBe("Sun, Nov 15, 2026, 5:00 PM");
    expect(formatEmailWallTime(payload.checkOutAt)).toBe("Mon, Nov 16, 2026, 4:00 PM");
  });

  it("builds branded subjects and plain-text essentials", () => {
    const subjects = bookingEmailSubjects(payload);
    expect(subjects.owner_new_booking).toContain("ES106EDD");
    expect(subjects.customer_confirmation).toContain("confirmed");

    const text = bookingEmailText("customer_acknowledgment", payload);
    expect(text).toContain("pending review");
    expect(text).toContain("ES106EDD");
    expect(text).toContain("$350.00");
    expect(text).toContain("26100 Ridge Rd");
    expect(text).toContain("Customer Agreement, Safety Rules & Liability Waiver");
    expect(text).toContain("https://www.mobilesaunarent.com/agreement");
  });

  it("renders email-safe HTML with charcoal and gold tone", () => {
    const html = bookingEmailHtml("customer_confirmation", payload);
    expect(html).toContain("#141512");
    expect(html).toContain("#c4a16d");
    expect(html).toContain("Ember Sauna Co.");
    expect(html).toContain("ES106EDD");
    expect(html).toContain("Booking confirmed");
    expect(html).toContain("Review safety instructions");
    expect(html).toContain("https://www.mobilesaunarent.com/agreement");
  });

  it("resolves owner and from addresses from env", () => {
    expect(resolveOwnerNotifyEmail({ BOOKING_NOTIFY_EMAIL: " Owner@Ember.test " })).toBe("owner@ember.test");
    expect(resolveOwnerNotifyEmail({ BOOKING_NOTIFY_EMAIL: "Owner <Owner@Ember.test>" })).toBe("owner@ember.test");
    expect(resolveOwnerNotifyEmail({ BOOKING_NOTIFY_EMAIL: '"Owner <Owner@Ember.test>"' })).toBe("owner@ember.test");
    expect(resolveOwnerNotifyEmail({ BOOKING_NOTIFY_EMAIL: "not-an-email" })).toBeNull();
    expect(resolveOwnerNotifyEmail({ ADMIN_EMAIL: "admin@ember.test" })).toBe("admin@ember.test");
    expect(resolveFromEmail({ RESEND_FROM_EMAIL: "Ember <bookings@mobilesaunarent.com>" })).toBe(
      "Ember <bookings@mobilesaunarent.com>",
    );
    expect(resolveFromEmail({ RESEND_FROM_EMAIL: '"Ember Sauna Co. <bookings@mobilesaunarent.com>"' })).toBe(
      "Ember Sauna Co. <bookings@mobilesaunarent.com>",
    );
    expect(resolveFromEmail({ RESEND_FROM_EMAIL: "bad-from" })).toBeNull();
  });

  it("skips sending when Resend is not configured", async () => {
    const result = await sendBookingEmail("owner_new_booking", payload, { env: {} });
    expect(result).toEqual({ kind: "owner_new_booking", sent: false, skipped: "unconfigured" });
  });

  it("sends through Resend with an idempotency key", async () => {
    const send = vi.fn(async () => ({ data: { id: "email_123" }, error: null }));
    const mailer: ResendMailer = { emails: { send } };

    const result = await sendBookingEmail("customer_rejection", payload, {
      env: {
        RESEND_API_KEY: "re_test",
        RESEND_FROM_EMAIL: "Ember Sauna Co. <bookings@mobilesaunarent.com>",
      },
      mailer,
    });

    expect(result).toEqual({
      kind: "customer_rejection",
      sent: true,
      fromDomain: "mobilesaunarent.com",
    });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "ada@example.com",
        subject: expect.stringContaining("ES106EDD"),
        html: expect.stringContaining("Request not accepted"),
      }),
      { idempotencyKey: "ember-ES106EDD-customer_rejection" },
    );
  });

  it("notifies the owner and customer when a booking is submitted", async () => {
    const send = vi.fn(async () => ({ data: { id: "email_123" }, error: null }));
    const mailer: ResendMailer = { emails: { send } };

    const results = await notifyBookingSubmitted(payload, {
      env: {
        RESEND_API_KEY: "re_test",
        RESEND_FROM_EMAIL: "Ember Sauna Co. <bookings@mobilesaunarent.com>",
        BOOKING_NOTIFY_EMAIL: "owner@ember.test",
      },
      mailer,
    });

    expect(results).toEqual([
      { kind: "owner_new_booking", sent: true, fromDomain: "mobilesaunarent.com" },
      { kind: "customer_acknowledgment", sent: true, fromDomain: "mobilesaunarent.com" },
    ]);
    expect(send).toHaveBeenCalledTimes(2);
    expect(send).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ to: "owner@ember.test" }),
      expect.anything(),
    );
    expect(send).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ to: "ada@example.com" }),
      expect.anything(),
    );
  });

  it("sends owner notify plus customer confirmation for fully discounted bookings", async () => {
    const send = vi.fn(async () => ({ data: { id: "email_123" }, error: null }));
    const mailer: ResendMailer = { emails: { send } };
    const freePayload = {
      ...payload,
      totalCents: 0,
      statusLabel: "Awaiting delivery",
    };

    const results = await notifyBookingCreated(freePayload, {
      env: {
        RESEND_API_KEY: "re_test",
        RESEND_FROM_EMAIL: "Ember Sauna Co. <bookings@mobilesaunarent.com>",
        BOOKING_NOTIFY_EMAIL: "owner@ember.test",
      },
      mailer,
      customerEmail: "confirmation",
    });

    expect(results).toEqual([
      { kind: "owner_new_booking", sent: true, fromDomain: "mobilesaunarent.com" },
      { kind: "customer_confirmation", sent: true, fromDomain: "mobilesaunarent.com" },
    ]);
    expect(send).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        to: "owner@ember.test",
        text: expect.stringContaining("already confirmed"),
      }),
      expect.anything(),
    );
    expect(send).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        to: "ada@example.com",
        subject: expect.stringContaining("confirmed"),
        text: expect.stringContaining("promo covered"),
      }),
      expect.anything(),
    );
  });

  it("keeps BOOKING_NOTIFY_EMAIL as owner To and booking email as customer To", async () => {
    const send = vi.fn(async () => ({ data: { id: "email_123" }, error: null }));
    const mailer: ResendMailer = { emails: { send } };
    const env = {
      RESEND_API_KEY: "re_test",
      RESEND_FROM_EMAIL: "Ember Sauna Co. <bookings@mobilesaunarent.com>",
      BOOKING_NOTIFY_EMAIL: "owner@ember.test",
    };

    await sendBookingEmail("owner_new_booking", payload, { env, mailer });
    await sendBookingEmail("customer_acknowledgment", payload, { env, mailer });
    await sendBookingEmail("customer_confirmation", payload, { env, mailer });
    await sendBookingEmail("customer_rejection", payload, { env, mailer });
    await sendBookingEmail("customer_cancellation", payload, { env, mailer });
    await sendBookingEmail("owner_cancellation", payload, { env, mailer });

    expect(send).toHaveBeenNthCalledWith(1, expect.objectContaining({ to: "owner@ember.test" }), expect.anything());
    expect(send).toHaveBeenNthCalledWith(2, expect.objectContaining({ to: "ada@example.com" }), expect.anything());
    expect(send).toHaveBeenNthCalledWith(3, expect.objectContaining({ to: "ada@example.com" }), expect.anything());
    expect(send).toHaveBeenNthCalledWith(4, expect.objectContaining({ to: "ada@example.com" }), expect.anything());
    expect(send).toHaveBeenNthCalledWith(5, expect.objectContaining({ to: "ada@example.com" }), expect.anything());
    expect(send).toHaveBeenNthCalledWith(6, expect.objectContaining({ to: "owner@ember.test" }), expect.anything());
  });

  it("logs a send failure without throwing", async () => {
    const send = vi.fn(async () => ({ data: null, error: { message: "rate limited" } }));
    const mailer: ResendMailer = { emails: { send } };
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const result = await sendBookingEmail("owner_cancellation", payload, {
      env: {
        RESEND_API_KEY: "re_test",
        RESEND_FROM_EMAIL: "Ember Sauna Co. <bookings@mobilesaunarent.com>",
        BOOKING_NOTIFY_EMAIL: "owner@ember.test",
      },
      mailer,
    });

    expect(result).toEqual({
      kind: "owner_cancellation",
      sent: false,
      error: "rate limited",
      reason: "rate_limited",
      fromDomain: "mobilesaunarent.com",
    });
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining("reason=rate_limited"),
    );
    error.mockRestore();
  });
});
