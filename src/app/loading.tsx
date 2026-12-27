import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div
      className="mx-auto min-h-dvh w-full max-w-6xl space-y-6 px-4 py-10 sm:px-6"
      data-route-skeleton=""
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Memuat halaman"
    >
      <div className="space-y-3">
        <Skeleton className="h-5 w-24 rounded-full" />
        <Skeleton className="h-10 w-64 max-w-full" />
        <SkeletonText lines={2} className="max-w-xl" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="surface-card space-y-3 p-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-16" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="surface-card space-y-4 p-6">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-24 w-full" />
        </div>
        <div className="surface-card space-y-4 p-6">
          <Skeleton className="h-6 w-40" />
          <SkeletonText lines={4} />
        </div>
      </div>
      <span className="sr-only">Memuat halaman…</span>
    </div>
  );
}
