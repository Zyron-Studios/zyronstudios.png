/** Fixed sign-in failure messages. Only these codes travel in the URL, so the page never echoes attacker-supplied text. */
export const OAUTH_FAILURES = {
  rejected: "The provider rejected the sign-in. Please try again.",
  unreachable: "Couldn't reach the provider. Please try again.",
  "no-identity": "The provider didn't return an identity.",
  "bad-token": "The sign-in response was invalid. Please try again.",
  unverified: "The sign-in could not be verified. Please try again.",
  "no-email": "That account has no verified email address, so we can't sign you in with it.",
} as const;
export type OAuthFailure = keyof typeof OAUTH_FAILURES;
export const oauthFailureText = (code?: string) =>
  code && Object.prototype.hasOwnProperty.call(OAUTH_FAILURES, code) ? OAUTH_FAILURES[code as OAuthFailure] : null;
