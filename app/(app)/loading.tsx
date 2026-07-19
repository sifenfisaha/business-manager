export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="h-6 w-48 animate-pulse rounded-md bg-surface-2" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-md bg-surface-2" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-lg border border-border bg-surface"
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-72 animate-pulse rounded-lg border border-border bg-surface lg:col-span-2" />
        <div className="h-72 animate-pulse rounded-lg border border-border bg-surface" />
      </div>
    </div>
  );
}
