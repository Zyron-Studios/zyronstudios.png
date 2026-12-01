import type { Metadata } from "next";
import { Wrench } from "lucide-react";

export const metadata: Metadata = { title: "Down for maintenance", robots: { index: false } };

/** Static maintenance page. Point your proxy/host maintenance rewrite at /maintenance. */
export default function Maintenance() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-royal-50 text-royal-700"><Wrench size={28} aria-hidden /></span>
      <h1 className="mt-5 text-3xl font-extrabold text-navy-900">We&apos;ll be right back</h1>
      <p className="mt-2 text-muted">MyRoomza is down for maintenance. Please check back shortly.</p>
    </div>
  );
}
