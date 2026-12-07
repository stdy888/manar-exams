export default function Loading() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4">
      <div className="h-8 w-48 bg-surface-raised rounded animate-pulse" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1,2,3,4].map(i => (
          <div key={i} className="rounded-xl border border-border bg-surface p-5">
            <div className="h-4 w-24 bg-surface-raised rounded animate-pulse mb-3" />
            <div className="h-8 w-16 bg-surface-raised rounded animate-pulse" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="h-4 w-32 bg-surface-raised rounded animate-pulse mb-4" />
        <div className="space-y-2">
          {[1,2,3].map(i => <div key={i} className="h-12 bg-surface-raised rounded animate-pulse" />)}
        </div>
      </div>
    </div>
  );
}
