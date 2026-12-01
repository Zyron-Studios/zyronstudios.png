import { createFileRoute } from "@tanstack/react-router";
import { accountId, json, whopFetch } from "../server/whop";

/**
 * POST /api/checkout-config { plan: "setup", email?, metadata? }
 * Creates a SETUP-mode checkout configuration: the buyer saves a card with Whop and is NOT charged.
 * Used right after the $500 deposit so the final balance can be billed to the stored method.
 * Returns the checkout configuration id (ch_...) for <Checkout checkoutConfiguration={...}>.
 */
export const Route = createFileRoute("/api/checkout-config")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const body = (await request.json().catch(() => ({}))) as { email?: string; metadata?: Record<string, string> };
        const res = await whopFetch("/checkout_configurations", {
          method: "POST",
          json: {
            company_id: accountId() || undefined,
            mode: "setup",
            metadata: { purpose: "final_balance_card_on_file", ...(body.metadata || {}) },
          },
        });
        if (!res.ok) return json({ error: "Could not create setup checkout", status: res.status, detail: res.data }, 502);
        return json({ id: (res.data as any).id });
      },
    },
  },
});
