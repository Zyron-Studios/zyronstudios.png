"use server";

import { redirect } from "next/navigation";
import { createSession } from "@/server/auth";
import { demoOAuthAllowed, findOrCreateOAuthUser } from "@/server/oauth";
import { safeNext } from "@/server/validate";

/** Demo "Continue with Google/Apple": signs into a clearly labelled demo account. Only available when real keys are absent and demo mode is allowed. */
export async function demoOAuthAction(fd: FormData) {
  if (!demoOAuthAllowed()) redirect("/sign-in?error=oauth");
  const provider = fd.get("provider") === "apple" ? "apple" : "google";
  const role = fd.get("role") === "provider" ? "provider" : "student";
  const user = findOrCreateOAuthUser({ sub: `demo-${provider}-${role}`, email: `demo-${provider}-${role}@example.com`, name: role === "provider" ? "Demo Host" : "Demo Student" }, role);
  if (!user) redirect("/sign-in?error=oauth-disabled");
  await createSession(user.id);
  redirect(safeNext(String(fd.get("next") ?? ""), role === "provider" ? "/provider/onboarding" : "/account/profile"));
}
