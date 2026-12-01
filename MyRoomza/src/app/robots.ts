import type { MetadataRoute } from "next";
import { site } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: ["*", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "PerplexityBot", "Google-Extended"].map((userAgent) => ({ userAgent, allow: "/", disallow: ["/account", "/saved", "/provider", "/admin", "/api", "/messages", "/demo-chat", "/u/", "/sign-in", "/register", "/forgot-password", "/reset-password", "/verify-email", "/forbidden"] })),
    sitemap: `${site.url}/sitemap.xml`,
  };
}
