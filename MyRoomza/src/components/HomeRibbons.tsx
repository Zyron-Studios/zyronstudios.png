"use client";

import Link from "next/link";
import { LogIn, MessageCircle, Sparkles, UserPlus } from "lucide-react";
import { useSession } from "./SessionProvider";

/** Ribbon under the hero: account access. */
export function HomeRibbons() {
  const { user, loaded } = useSession();
  return (
    <section aria-label="Join MyRoomza" className="relative z-10 mx-auto max-w-7xl space-y-3 px-4 pt-10 sm:px-6">
      <div className="relative overflow-hidden rounded-2xl border border-royal-100 bg-gradient-to-r from-royal-50 via-white to-royal-50 p-4 shadow-card sm:flex sm:items-center sm:justify-between sm:gap-4 sm:px-6">
        <p className="flex items-center gap-2 font-semibold text-navy-900">
          <Sparkles size={18} aria-hidden className="shrink-0 text-coral-600" />
          {!loaded ? "Student homes, reviews and direct chat with hosts." : user ? `Welcome back, ${user.name.split(" ")[0]}. Pick up your chats and saved places.` : "Join MyRoomza free: save places, chat with hosts and leave reviews."}
        </p>
        <div className="mt-3 flex flex-wrap gap-2 sm:mt-0">
          {user ? (
            <>
              <Link href="/messages" className="btn btn-primary !min-h-10 !px-4 text-sm"><MessageCircle size={16} aria-hidden /> Messages</Link>
              <Link href="/saved" className="btn btn-outline !min-h-10 !px-4 text-sm">Saved</Link>
              <Link href="/demo-chat" className="btn btn-outline !min-h-10 !px-4 text-sm">Demo chat</Link>
            </>
          ) : (
            <>
              <Link href="/sign-in" className="btn btn-outline !min-h-10 !px-4 text-sm"><LogIn size={16} aria-hidden /> Log in</Link>
              <Link href="/register" className="btn btn-primary !min-h-10 !px-4 text-sm"><UserPlus size={16} aria-hidden /> Sign up</Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
