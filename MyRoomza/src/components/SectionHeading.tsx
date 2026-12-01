import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function SectionHeading({ eyebrow, title, intro, href, hrefLabel }: {
  eyebrow?: string; title: string; intro?: string; href?: string; hrefLabel?: string;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && <p className="text-sm font-bold uppercase tracking-wider text-coral-600">{eyebrow}</p>}
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">{title}</h2>
        {intro && <p className="mt-2 text-muted">{intro}</p>}
      </div>
      {href && (
        <Link href={href} className="inline-flex items-center gap-1.5 font-semibold text-royal-700 hover:underline">
          {hrefLabel ?? "View all"} <ArrowRight size={16} aria-hidden />
        </Link>
      )}
    </div>
  );
}
