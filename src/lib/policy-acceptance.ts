export const POLICY_REQUIRED_MESSAGE =
  "Please agree to the Rental Policy before continuing.";

export function hasAcceptedPolicy(body: Record<string, unknown>) {
  return body.policyAccepted === true;
}
