/**
 * Thin wrapper around the Whop pixel. `window.whop.track` is injected by Whop before app code runs.
 * Page views and checkout events are tracked automatically; these are our custom events.
 */
declare global {
  interface Window {
    whop?: { track?: (name: string, props?: Record<string, unknown>) => void };
  }
}

export type TrackEvent = "estimate_requested" | "service_viewed" | "deposit_started";

const eventId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now() + Math.random());

export function track(name: TrackEvent, props: Record<string, unknown> = {}): string {
  const event_id = eventId();
  try {
    window.whop?.track?.(name, { ...props, event_id });
  } catch {
    /* tracking must never break the page */
  }
  return event_id;
}
