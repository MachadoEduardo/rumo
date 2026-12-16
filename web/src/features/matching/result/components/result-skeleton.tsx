import { Skeleton } from "@/shared/ui/skeleton";

export function ResultSkeleton() {
  return (
    <div role="status" aria-label="Carregando o resultado" className="mx-auto max-w-5xl">
      <Skeleton className="mt-3 h-5 w-20" />
      <Skeleton className="mt-6 h-9 w-96 max-w-full" />
      <Skeleton className="mt-3 h-5 w-60 max-w-full" />
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="rounded-2xl border border-border p-4 sm:p-6">
          <div className="flex items-center gap-4">
            <Skeleton className="size-24 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-7 w-36 max-w-full" />
              <Skeleton className="h-5 w-28 max-w-full" />
            </div>
          </div>
          <Skeleton className="mt-4 h-9" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-8 w-52" />
          {[0, 1].map((card) => (
            <div key={card} className="rounded-2xl border border-border p-4 sm:p-6">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="mt-3 h-6 w-64 max-w-full" />
              <Skeleton className="mt-4 h-5" />
              <Skeleton className="mt-2 h-5 w-3/4" />
              <Skeleton className="mt-6 h-11 w-72 max-w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
