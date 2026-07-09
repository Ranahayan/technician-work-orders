/** Route-transition skeleton for the detail/edit routes (a single record card). */
export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl space-y-6" aria-hidden>
      <div className="flex items-center justify-between gap-3">
        <div className="h-4 w-32 animate-pulse rounded bg-line" />
        <div className="h-4 w-16 animate-pulse rounded bg-line" />
      </div>
      <div className="overflow-hidden rounded-lg border border-line bg-panel">
        <div className="space-y-6 p-6">
          <div className="flex items-center gap-3">
            <div className="h-5 w-20 animate-pulse rounded-full bg-line" />
            <div className="h-5 w-16 animate-pulse rounded bg-line" />
          </div>
          <div className="h-7 w-2/3 animate-pulse rounded-md bg-line" />
          <div className="space-y-2">
            <div className="h-3 w-full animate-pulse rounded bg-line" />
            <div className="h-3 w-5/6 animate-pulse rounded bg-line" />
          </div>
          <div className="grid grid-cols-1 gap-4 border-t border-line pt-4 sm:grid-cols-2">
            <div className="h-8 animate-pulse rounded bg-line" />
            <div className="h-8 animate-pulse rounded bg-line" />
          </div>
        </div>
      </div>
    </div>
  );
}
