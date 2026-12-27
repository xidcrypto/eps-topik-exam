export default function Loading() {
  return (
    <div className="mx-auto flex w-full max-w-6xl items-center px-4 py-16 sm:px-6" role="status" aria-live="polite">
      <div className="h-10 w-10 animate-pulse rounded-full bg-primary/30" />
      <p className="ml-4 text-muted-foreground">Memuat halaman…</p>
    </div>
  );
}
