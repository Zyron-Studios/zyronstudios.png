/* eslint-disable @next/next/no-img-element */
/** Round profile picture, or the person's initials on a brand gradient when they haven't added one. */
export function Avatar({ name, url, size = 40, className = "" }: { name: string; url?: string | null; size?: number; className?: string }) {
  const initials = name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";
  return url ? (
    <img src={url} alt="" width={size} height={size} style={{ width: size, height: size }} className={`shrink-0 rounded-full object-cover ${className}`} />
  ) : (
    <span aria-hidden style={{ width: size, height: size, fontSize: Math.max(11, size * 0.38) }} className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-royal-600 to-coral-600 font-extrabold text-white ${className}`}>{initials}</span>
  );
}
