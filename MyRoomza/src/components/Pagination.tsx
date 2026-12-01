import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({ page, pages, hrefFor }: { page: number; pages: number; hrefFor: (p: number) => string }) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  const cls = "flex size-11 items-center justify-center rounded-xl border border-line bg-white text-sm font-semibold hover:border-royal-500";
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-2">
      {page > 1 && <Link href={hrefFor(page - 1)} rel="prev" aria-label="Previous page" className={cls}><ChevronLeft size={18} aria-hidden /></Link>}
      {nums.map((n, i) => (
        <span key={n} className="contents">
          {i > 0 && nums[i - 1] !== n - 1 && <span aria-hidden className="px-1 text-muted">…</span>}
          <Link href={hrefFor(n)} aria-current={n === page ? "page" : undefined} aria-label={`Page ${n}`} className={`${cls} ${n === page ? "!border-royal-600 !bg-royal-600 text-white" : ""}`}>{n}</Link>
        </span>
      ))}
      {page < pages && <Link href={hrefFor(page + 1)} rel="next" aria-label="Next page" className={cls}><ChevronRight size={18} aria-hidden /></Link>}
    </nav>
  );
}
