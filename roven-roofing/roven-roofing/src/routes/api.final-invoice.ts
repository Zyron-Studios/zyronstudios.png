import { createFileRoute } from "@tanstack/react-router";
import { accountId, json, requireAdmin, whopFetch } from "../server/whop";

/**
 * POST /api/final-invoice   (contractor-only; header: Authorization: Bearer $ADMIN_TOKEN)
 * body: { email, customerName, amount (USD), description?, autoCharge?: boolean, dueInDays?: number }
 *
 *  - Creates a one-off variant (plan) for the final balance           POST /variants
 *  - Creates the invoice for that variant                             POST /invoices
 *  - autoCharge=true  -> attaches the customer's stored payment method (from the deposit setup intent)
 *                        so Whop charges it when the invoice is issued.
 *  - autoCharge=false -> emails the invoice so the customer pays manually.
 */
export const Route = createFileRoute("/api/final-invoice")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const denied = requireAdmin(request);
        if (denied) return denied;

        const b = (await request.json().catch(() => ({}))) as {
          email?: string; customerName?: string; amount?: number; description?: string; autoCharge?: boolean; dueInDays?: number; paymentMethodId?: string;
        };
        if (!b.email || !b.customerName || !b.amount || b.amount <= 0) return json({ error: "email, customerName and amount are required" }, 422);

        const productId = process.env.WHOP_PRODUCT_ID;
        const variant = await whopFetch("/variants", {
          method: "POST",
          json: {
            product_id: productId,
            plan_type: "one_time",
            initial_price: Math.round(b.amount * 100) / 100,
            currency: "usd",
            title: b.description || "Roofing project — final balance",
            visibility: "hidden",
          },
        });
        if (!variant.ok) return json({ error: "Could not create balance line item", status: variant.status, detail: variant.data }, 502);
        const variantId = (variant.data as any).id;

        // Find the stored method saved at deposit checkout (unless the contractor passed one).
        let paymentMethodId = b.paymentMethodId;
        if (b.autoCharge && !paymentMethodId) {
          const pm = await whopFetch(`/payment_methods?${new URLSearchParams({ email: b.email, account_id: accountId() })}`);
          paymentMethodId = (pm.data as any)?.data?.[0]?.id;
          if (!paymentMethodId) return json({ error: "No stored payment method found for this customer — send for manual payment (autoCharge:false)." }, 409);
        }

        const dueAt = new Date(Date.now() + (b.dueInDays ?? 7) * 86400000).toISOString();
        const invoice = await whopFetch("/invoices", {
          method: "POST",
          json: {
            account_id: accountId(),
            email_address: b.email,
            customer_name: b.customerName,
            items: [{ variant_id: variantId, quantity: 1 }],
            due_at: dueAt,
            recipient_emails: [b.email],
            ...(b.autoCharge ? { payment_method_id: paymentMethodId } : {}),
            metadata: { type: "final_balance" },
          },
        });
        if (!invoice.ok) return json({ error: "Could not create invoice", status: invoice.status, detail: invoice.data }, 502);

        return json({ ok: true, invoiceId: (invoice.data as any).id, mode: b.autoCharge ? "auto_charge_stored_method" : "sent_for_manual_payment", detail: invoice.data });
      },
    },
  },
});
