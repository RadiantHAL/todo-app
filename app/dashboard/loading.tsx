export default function DashboardLoading() {
  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-pulse">
      <div className="flex items-end justify-between border-b border-[var(--auth-border-soft)] pb-4">
        <div className="space-y-2">
          <div className="h-3 w-24 rounded bg-[var(--auth-border-soft)]" />
          <div className="h-7 w-36 rounded bg-[var(--auth-border-soft)]" />
        </div>
        <div className="h-8 w-56 rounded bg-[var(--auth-border-soft)]" />
      </div>

      <div className="h-14 rounded-md border border-[var(--auth-border-soft)] bg-[var(--auth-card)]" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="h-44 rounded-md border border-[var(--auth-border-soft)] bg-[var(--auth-card)]"
          />
        ))}
      </div>
    </div>
  );
}
