export type ResendFailureReason =
  | "domain_not_verified"
  | "testing_recipient_only"
  | "invalid_api_key"
  | "invalid_from"
  | "invalid_to"
  | "rate_limited"
  | "send_failed";

export type ResendErrorLike = {
  message?: string;
  name?: string;
  statusCode?: number | null;
} | null | undefined;

/**
 * Map Resend API errors to stable, non-secret reason codes for logs + API clients.
 * User-facing copy should stay generic; these codes help operators fix Vercel/Resend config.
 */
export function classifyResendFailure(error: ResendErrorLike, fallbackMessage = ""): ResendFailureReason {
  const message = `${error?.message ?? ""} ${fallbackMessage}`.toLowerCase();
  const name = (error?.name ?? "").toLowerCase();
  const status = error?.statusCode ?? null;

  if (
    message.includes("domain is not verified")
    || message.includes("domain not verified")
    || (message.includes("verify a domain") && message.includes("from"))
  ) {
    return "domain_not_verified";
  }
  if (
    message.includes("only send testing emails to your own email")
    || message.includes("only send testing emails")
    || message.includes("verify a domain at resend.com/domains")
  ) {
    return "testing_recipient_only";
  }
  if (
    status === 401
    || name.includes("authentication")
    || message.includes("api key is invalid")
    || message.includes("missing api key")
    || message.includes("unauthorized")
  ) {
    return "invalid_api_key";
  }
  if (message.includes("from") && (message.includes("invalid") || message.includes("missing"))) {
    return "invalid_from";
  }
  if (
    (message.includes("to") || message.includes("recipient"))
    && (message.includes("invalid") || message.includes("missing"))
  ) {
    return "invalid_to";
  }
  if (status === 429 || message.includes("rate limit") || message.includes("too many")) {
    return "rate_limited";
  }
  return "send_failed";
}

export function formatResendFailureLog(
  scope: string,
  error: ResendErrorLike,
  extras: Record<string, string | null | undefined> = {},
) {
  const reason = classifyResendFailure(error);
  const parts = [
    `[${scope}] failed reason=${reason}`,
    error?.name ? `name=${error.name}` : null,
    error?.statusCode != null ? `status=${error.statusCode}` : null,
    error?.message ? `message=${error.message}` : null,
    ...Object.entries(extras)
      .filter(([, value]) => Boolean(value))
      .map(([key, value]) => `${key}=${value}`),
  ].filter(Boolean);
  return parts.join(" ");
}
