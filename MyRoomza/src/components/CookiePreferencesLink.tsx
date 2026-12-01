"use client";

export const OPEN_COOKIE_PREFS = "myroomza:open-cookie-prefs";

export function CookiePreferencesLink() {
  return (
    <button type="button" className="hover:text-white hover:underline"
      onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_PREFS))}>
      Cookie preferences
    </button>
  );
}
