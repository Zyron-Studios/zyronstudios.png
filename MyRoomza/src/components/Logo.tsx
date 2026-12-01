type Props = { variant?: "default" | "light"; compact?: boolean; className?: string };

/** Original MyRoomza mark: a minimalist line drawing of an apartment block with a pitched roof and a lit window. */
export function LogoMark({ size = 36, light = false }: { size?: number; light?: boolean }) {
  const ink = light ? "#ffffff" : "#0b1f4b";
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" focusable="false">
      <g stroke={ink} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 34.5h30" />
        <path d="M9 34.5V17.5L20 7l11 10.5v17" />
        <path d="M15 34.5v-6h10v6" />
        <path d="M14.5 21.5h3M22.5 21.5h3" />
      </g>
      <rect className="mr-bulb-win" x="22.2" y="23" width="3.6" height="3" rx="0.8" fill="#ff8a3d" />
    </svg>
  );
}

export function Logo({ variant = "default", compact = false, className = "" }: Props) {
  const light = variant === "light";
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark light={light} size={compact ? 30 : 36} />
      <span className={`font-display font-bold tracking-tight ${compact ? "text-xl" : "text-2xl"} ${light ? "text-white" : "text-navy-900"}`}>
        My<span className={`mr-bulb ${light ? "mr-bulb-light" : ""}`}>Roomza</span>
      </span>
    </span>
  );
}
