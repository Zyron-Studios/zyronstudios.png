export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6" aria-busy="true" aria-label="Loading results">
      <div className="skeleton h-9 w-72" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[19rem_1fr]">
        <div className="skeleton hidden h-[32rem] lg:block" />
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <li key={i} className="card overflow-hidden"><div className="skeleton aspect-[4/3] !rounded-none" /><div className="space-y-2 p-4"><div className="skeleton h-4 w-2/3" /><div className="skeleton h-5 w-full" /><div className="skeleton h-6 w-1/3" /></div></li>)}</ul>
      </div>
    </div>
  );
}
