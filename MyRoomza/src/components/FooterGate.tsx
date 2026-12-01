"use client";

import { usePathname } from "next/navigation";

const NO_FOOTER = ["/sign-in", "/register", "/forgot-password", "/reset-password", "/verify-email"];

/** Sign-in and sign-up screens are kept clean: no footer. */
export function FooterGate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return NO_FOOTER.some((p) => path === p || path.startsWith(`${p}/`)) ? null : <>{children}</>;
}
