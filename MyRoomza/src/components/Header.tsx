"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, UserRound, X } from "lucide-react";
import { Avatar } from "./Avatar";
import { Logo } from "./Logo";
import { mainNav } from "@/config/site";
import { useSession } from "./SessionProvider";
import { signOutAction } from "@/app/actions/auth";

/** Profile bubble: its own round button, separate from the centre navigation pill. */
function AccountBubble({ dark }: { dark: boolean }) {
  const { user, loaded } = useSession();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);

  const bubble = `relative flex size-[3.625rem] shrink-0 items-center justify-center rounded-full border transition-[background-color,box-shadow,border-color,color] duration-300 xl:size-[4.125rem] ${
    dark ? "border-white/20 bg-navy-950/45 text-white shadow-[0_8px_32px_-8px_rgb(0_0_0/0.5)] backdrop-blur-xl hover:bg-navy-950/70" : "border-line bg-white/95 text-navy-900 shadow-card backdrop-blur hover:bg-royal-50"}`;

  if (!loaded) return <span className="size-[3.625rem] shrink-0 xl:size-[4.125rem]" aria-hidden />;
  if (!user) {
    return (
      <Link href="/sign-in" aria-label="Sign in" title="Sign in or sign up" className={bubble}>
        <UserRound size={22} aria-hidden />
      </Link>
    );
  }
  const first = user.name.split(" ")[0];
  const pct = user.profilePercent ?? 100;
  const item = "flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-royal-50";
  return (
    <div ref={ref} className="relative shrink-0">
      <button type="button" aria-expanded={open} aria-haspopup="menu" aria-label={`Account menu for ${first}`} onClick={() => setOpen((v) => !v)} className={bubble}>
        <Avatar name={user.name} url={user.avatarUrl} size={40} />
        {(user.unread ?? 0) > 0 && <span className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-coral-600 px-1 text-[11px] font-bold text-white ring-2 ring-white" aria-label={`${user.unread} unread messages`}>{user.unread}</span>}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-line bg-white p-2 text-navy-900 shadow-lift">
          <Link role="menuitem" href="/account/profile" onClick={() => setOpen(false)} className="mb-1 flex items-center gap-3 rounded-xl p-2 hover:bg-royal-50">
            <Avatar name={user.name} url={user.avatarUrl} size={44} />
            <span className="min-w-0"><span className="block truncate font-bold">{user.name}</span><span className="block text-xs text-muted">View and edit profile</span></span>
          </Link>
          {pct < 100 && (
            <Link role="menuitem" href="/account/profile" onClick={() => setOpen(false)} className="mb-1 block rounded-xl bg-royal-50 px-3 py-2 text-xs font-semibold text-royal-700">
              Profile {pct}% complete
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white"><span className="block h-full rounded-full bg-gradient-to-r from-royal-600 to-coral-600" style={{ width: `${pct}%` }} /></span>
            </Link>
          )}
          <Link role="menuitem" href="/account/profile" onClick={() => setOpen(false)} className={item}>My profile &amp; reviews</Link>
          <Link role="menuitem" href="/messages" onClick={() => setOpen(false)} className={item}>Messages {(user.unread ?? 0) > 0 && <span className="rounded-full bg-coral-600 px-2 text-xs font-bold text-white">{user.unread}</span>}</Link>
          <Link role="menuitem" href="/saved" onClick={() => setOpen(false)} className={item}>Saved residences</Link>
          <Link role="menuitem" href="/account" onClick={() => setOpen(false)} className={item}>Account &amp; password</Link>
          {(user.role === "provider" || user.role === "admin") && <Link role="menuitem" href="/provider" onClick={() => setOpen(false)} className={item}>Provider dashboard</Link>}
          {user.role === "admin" && <Link role="menuitem" href="/admin" onClick={() => setOpen(false)} className={item}>Admin</Link>}
          <form action={signOutAction}><button role="menuitem" className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-royal-50">Sign out</button></form>
        </div>
      )}
    </div>
  );
}

export function Header() {
  const pathname = usePathname();
  const home = pathname === "/";
  const { user } = useSession();
  // Menu is "open" only for the page it was opened on, so navigating closes it automatically.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const menuOpen = openPath === pathname;
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenPath(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Dark glass over the hero; solid white once scrolled or on inner pages (always readable).
  const dark = home && !scrolled && !menuOpen;
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const skin = dark
    ? "border-white/20 bg-navy-950/45 text-white shadow-[0_8px_32px_-8px_rgb(0_0_0/0.5)] backdrop-blur-xl"
    : "border-line bg-white/95 text-navy-900 shadow-card backdrop-blur";

  const mobileLinks = [...mainNav, { href: "/universities", label: "Universities & Colleges" }, { href: "/provinces", label: "Provinces & Cities" }];

  return (
    <header className={`${home ? "fixed inset-x-0 top-0" : "sticky top-0"} z-40 px-3 pt-3 sm:px-6 sm:pt-4`}>
      <div className="mx-auto flex max-w-7xl items-start gap-2.5 xl:gap-3">
      <div className={`min-w-0 flex-1 border transition-[background-color,box-shadow,border-color,color] duration-300 ${skin} ${menuOpen ? "rounded-3xl" : "rounded-full"}`}>
        <div className="flex h-14 items-center justify-between gap-3 pl-4 pr-2 xl:h-16 xl:pl-6 xl:pr-3">
          <Link href="/" aria-label="MyRoomza home" className="shrink-0">
            <Logo compact variant={dark ? "light" : "default"} />
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 xl:flex">
            {mainNav.map((l) => (
              <Link key={l.href} href={l.href} aria-current={isActive(l.href) ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  isActive(l.href)
                    ? dark ? "bg-white/20 text-white" : "bg-royal-50 text-royal-700"
                    : dark ? "text-white/90 hover:bg-white/15" : "text-navy-900 hover:bg-royal-50"}`}>
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-1.5 xl:flex">
            <Link href="/list-your-residence" className="rounded-full bg-coral-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-coral-700">List Your Residence</Link>
          </div>

          <button type="button" aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setOpenPath(menuOpen ? null : pathname)}
            className={`flex size-11 items-center justify-center rounded-full xl:hidden ${dark ? "text-white hover:bg-white/15" : "text-navy-900 hover:bg-royal-50"}`}>
            {menuOpen ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
          </button>
        </div>

        {menuOpen && (
          <div id="mobile-menu" className="max-h-[calc(100dvh-6rem)] overflow-y-auto border-t border-line px-3 pb-4 pt-2 text-navy-900 xl:hidden">
            <nav aria-label="Mobile menu" className="flex flex-col">
              {mobileLinks.map((l) => (
                <Link key={l.href} href={l.href} className="rounded-xl px-3 py-3 font-semibold hover:bg-royal-50">{l.label}</Link>
              ))}
            </nav>
            <div className="mt-2 grid gap-2">
              <Link href="/list-your-residence" className="btn btn-accent w-full">List Your Residence</Link>
              {user ? (
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/account" className="btn btn-outline">Account</Link>
                  <form action={signOutAction}><button className="btn btn-outline w-full">Sign out</button></form>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/sign-in" className="btn btn-outline">Sign in</Link>
                  <Link href="/register" className="btn btn-outline">Register</Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      <AccountBubble dark={dark} />
      </div>
    </header>
  );
}
