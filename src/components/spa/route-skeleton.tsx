import { Skeleton } from "@/components/ui/skeleton";

export function RouteSkeleton() {
  return (
    <div
      className="mx-auto min-h-dvh w-full max-w-6xl space-y-4 px-4 py-8 sm:px-6"
      data-route-skeleton=""
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">Memuat halaman</span>
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-72 max-w-full" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-32 rounded-[var(--radius)]" />
        <Skeleton className="h-32 rounded-[var(--radius)]" />
      </div>
      <Skeleton className="h-48 rounded-[var(--radius)]" />
    </div>
  );
}
