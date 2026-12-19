import { Skeleton } from "@/components/ui/skeleton";
import type { DirectoryView } from "@/lib/directory/search-params";

const placeholders = Array.from({ length: 6 }, (_, index) => index);

export function ResultsSkeleton({ view }: { view: DirectoryView }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4">
      <span className="sr-only">Loading resources…</span>
      <Skeleton className="h-5 w-48" />
      {view === "card" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {placeholders.map((item) => (
            <div
              key={item}
              className="flex flex-col gap-3 rounded-xl p-0 ring-1 ring-foreground/10"
            >
              <Skeleton className="aspect-[16/9] w-full rounded-b-none" />
              <div className="flex flex-col gap-2 p-4">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {placeholders.map((item) => (
            <div key={item} className="flex gap-4 rounded-xl p-4 ring-1 ring-foreground/10">
              <Skeleton className="hidden size-32 shrink-0 sm:block" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-6 w-1/2" />
                <Skeleton className="h-4 w-full" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
