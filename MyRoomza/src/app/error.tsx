"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // The error detail is intentionally not rendered, to avoid leaking internals.
  return (
    <div role="alert" className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <h1 className="text-2xl font-extrabold text-navy-900">Something went wrong</h1>
      <p className="mt-2 text-muted">We hit a problem loading this page. Please try again.</p>
      <button className="btn btn-primary mt-6" onClick={reset}>Try again</button>
    </div>
  );
}
