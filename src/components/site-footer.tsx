import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-card/40">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:px-6">
        <p>
          Platform latihan mandiri untuk persiapan EPS-TOPIK. <strong className="font-semibold text-foreground">Bukan situs resmi HRD Korea.</strong>{" "}
          Seleksi kerja yang sebenarnya juga bergantung pada peringkat dan kuota.
        </p>
        <div className="flex flex-wrap gap-4">
          <Link href="/privacy" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Kebijakan privasi</Link>
          <Link href="/login" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Masuk</Link>
        </div>
      </div>
    </footer>
  );
}
