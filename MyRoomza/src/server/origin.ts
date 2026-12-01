import "server-only";

/** CSRF defence for JSON route handlers: require same-origin requests (server actions already enforce this). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).host === (req.headers.get("host") ?? ""); } catch { return false; }
}
