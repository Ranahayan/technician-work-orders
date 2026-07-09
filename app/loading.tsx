/** Route-transition skeleton for the list. */
export default function Loading() {
  return (
    <div className="space-y-6" aria-hidden>
      <div className="space-y-2">
        <div className="h-7 w-40 animate-pulse rounded-md bg-line" />
        <div className="h-4 w-24 animate-pulse rounded bg-line" />
      </div>
      <div className="h-10 animate-pulse rounded-md bg-line" />
      <div className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-5 py-4">
            <div className="h-3 w-16 animate-pulse rounded bg-line" />
            <div className="h-3 flex-1 animate-pulse rounded bg-line" />
            <div className="h-3 w-16 animate-pulse rounded bg-line" />
          </div>
        ))}
      </div>
    </div>
  );
}
