import { oauthFailureText } from "@/lib/oauthMessages";
/** "Continue with Google / Apple". Plain links to the OAuth start route, so they work without client JavaScript. */
export function OAuthButtons({ next = "", role = "", refCode = "" }: { next?: string; role?: string; refCode?: string }) {
  const q = new URLSearchParams();
  if (next) q.set("next", next);
  if (role === "provider") q.set("role", "provider");
  if (refCode) q.set("ref", refCode);
  const qs = q.toString() ? `?${q}` : "";
  const btn = "btn btn-outline w-full justify-center gap-3 !min-h-12";
  return (
    <div className="space-y-2.5">
      <a href={`/api/auth/google${qs}`} className={btn}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 12-2.1 16-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
        Continue with Google
      </a>
      <a href={`/api/auth/apple${qs}`} className={btn}>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill="currentColor"><path d="M16.4 12.6c0-2.5 2-3.7 2.1-3.8-1.2-1.7-3-1.9-3.6-1.9-1.5-.2-3 .9-3.8.9-.8 0-2-.9-3.3-.8-1.7 0-3.3 1-4.1 2.5-1.8 3.100-.5 7.600 1.300 10.100.9 1.200 1.900 2.600 3.200 2.500 1.300-.1 1.800-.8 3.300-.8s2 .8 3.300.8c1.400 0 2.300-1.200 3.100-2.400 1-1.400 1.400-2.800 1.400-2.900-.1 0-2.700-1-2.800-4.200zM14 5.300c.7-.9 1.200-2 1-3.200-1 0-2.300.7-3 1.600-.7.800-1.200 2-1.100 3.100 1.100.1 2.300-.6 3.100-1.500z"/></svg>
        Continue with Apple
      </a>
      <div className="flex items-center gap-3 pt-1 text-xs font-semibold uppercase tracking-wide text-muted"><span className="h-px flex-1 bg-line" />or use your email<span className="h-px flex-1 bg-line" /></div>
    </div>
  );
}

export function oauthErrorMessage(error?: string, provider?: string, reason?: string): string | null {
  switch (error) {
    case "oauth-not-configured": return `Sign in with ${provider === "apple" ? "Apple" : "Google"} isn't switched on for this site yet. Use your email below, or ask the site owner to add the ${provider === "apple" ? "Apple" : "Google"} keys.`;
    case "oauth-cancelled": return "Sign-in was cancelled. You can try again or use your email.";
    case "oauth-expired": return "That sign-in link expired. Please try again.";
    case "oauth-failed": return oauthFailureText(reason) ?? "We couldn't complete that sign-in. Please try again.";
    case "oauth-disabled": return "This account has been disabled. Contact support if you think this is a mistake.";
    case "oauth-busy": return "Too many attempts. Please wait a few minutes.";
    case "oauth": return "That sign-in option isn't available.";
    default: return null;
  }
}
