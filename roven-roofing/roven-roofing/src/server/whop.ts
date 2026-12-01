/**
 * Server-only helpers. Inside Whop Websites, fetches to WHOP_API_ORIGIN are authenticated by an injected
 * app key. If a call returns 403 (e.g. payment:charge scope), set your own key:
 *   whop apps secrets set --secret WHOP_API_KEY=<key with the needed scopes>
 */
const origin = () => process.env.WHOP_API_ORIGIN || "https://api.whop.com";

export async function whopFetch<T = any>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<{ ok: boolean; status: number; data: T }> {
  const headers: Record<string, string> = { "content-type": "application/json", ...(init.headers as Record<string, string>) };
  if (process.env.WHOP_API_KEY) headers.authorization = `Bearer ${process.env.WHOP_API_KEY}`;
  const res = await fetch(`${origin()}/api/v1${path}`, {
    ...init,
    headers,
    body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
  });
  const text = await res.text();
  let data: any = text;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    /* keep raw text */
  }
  return { ok: res.ok, status: res.status, data };
}

export const accountId = () => process.env.WHOP_ACCOUNT_ID || "";

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export function requireAdmin(request: Request): Response | null {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return json({ error: "ADMIN_TOKEN secret is not configured" }, 500);
  const got = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  return got === expected ? null : json({ error: "Unauthorized" }, 401);
}
