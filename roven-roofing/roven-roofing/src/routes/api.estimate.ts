import { createFileRoute } from "@tanstack/react-router";
import { accountId, json, whopFetch } from "../server/whop";

/**
 * POST /api/estimate — creates a lead in Whop.
 *  1. POST /leads        (Leads API, scope lead:manage)  -> the lead record
 *  2. POST /events       (Events API, scope event:create) -> server-side `lead` conversion, deduped with the browser event
 * The response says exactly what succeeded so the UI never claims a lead that wasn't created.
 */
export const Route = createFileRoute("/api/estimate")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        let b: Record<string, string> = {};
        try {
          b = await request.json();
        } catch {
          return json({ ok: false, error: "Invalid JSON" }, 400);
        }
        const { fullName, email, phone, address, serviceType, timeframe, notes, eventId, honeypot } = b;
        if (honeypot) return json({ ok: true }); // bots
        if (!fullName?.trim() || !/^\S+@\S+\.\S+$/.test(email || "") || (phone || "").replace(/\D/g, "").length < 10 || !address?.trim()) {
          return json({ ok: false, error: "Please complete name, a valid email, phone and property address." }, 422);
        }

        const metadata = { fullName, email, phone, address, serviceType, timeframe, notes: (notes || "").slice(0, 1000), source: "estimate_form" };

        const lead = await whopFetch("/leads", {
          method: "POST",
          json: {
            company_id: accountId() || undefined,
            product_id: process.env.WHOP_PRODUCT_ID || undefined,
            referrer: request.headers.get("referer") || undefined,
            metadata,
          },
        });

        const event = await whopFetch("/events", {
          method: "POST",
          json: {
            event_name: "lead",
            event_id: eventId || undefined,
            account_id: accountId() || undefined,
            action_source: "website",
            user: { email, phone, first_name: fullName.split(" ")[0] },
            custom_data: { service: serviceType, timeframe },
          },
        });

        if (!lead.ok && !event.ok) {
          return json({ ok: false, error: "We couldn't record your request. Please call us instead.", detail: { lead: lead.status, event: event.status } }, 502);
        }
        return json({ ok: true, leadCreated: lead.ok, leadId: lead.ok ? (lead.data as any)?.id : undefined, eventRecorded: event.ok });
      },
    },
  },
});
