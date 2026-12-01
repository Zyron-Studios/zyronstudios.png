"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Heart, Home, Map, User } from "lucide-react";

const items = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/accommodation", label: "Explore", Icon: Compass },
  { href: "/map", label: "Map", Icon: Map },
  { href: "/saved", label: "Saved", Icon: Heart },
  { href: "/account", label: "Account", Icon: User },
];

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgb(11_31_75/0.25)] backdrop-blur lg:hidden">
      <ul className="mx-auto grid h-16 max-w-xl grid-cols-5">
        {items.map(({ href, label, Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href) || (href === "/account" && pathname.startsWith("/provider"));
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined}
                className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors ${active ? "text-royal-700" : "text-muted hover:text-navy-900"}`}>
                {active && <span aria-hidden className="absolute top-0 h-1 w-8 rounded-b-full bg-coral-600" />}
                <Icon size={22} strokeWidth={active ? 2.5 : 2} aria-hidden />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
