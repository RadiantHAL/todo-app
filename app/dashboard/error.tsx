"use client";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-xl mx-auto border border-red-500/40 bg-[var(--auth-card)] rounded-md p-6 shadow-[4px_4px_0px_0px_var(--auth-shadow)] space-y-3">
      <p className="font-mono text-xs uppercase tracking-widest text-red-600 dark:text-red-400">
        error / workspace
      </p>
      <h2 className="text-lg font-semibold text-[var(--auth-ink)]">
        Something went wrong loading your tasks
      </h2>
      <p className="font-mono text-xs text-[var(--auth-ink)]/65">
        {error.message || "Unexpected error"}
      </p>
      <button
        type="button"
        onClick={reset}
        className="px-3.5 py-1.5 bg-[var(--auth-ink)] text-[var(--auth-on-ink)] font-mono text-xs uppercase tracking-wider rounded-md cursor-pointer"
      >
        Try again
      </button>
    </div>
  );
}
