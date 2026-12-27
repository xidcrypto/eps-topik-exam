import Link from "next/link";
import { buttonClassName } from "@/components/ui/button";

export default function ForbiddenPage() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-start gap-4 px-4 py-16 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-wide text-destructive">403</p>
      <h1 className="text-3xl font-bold tracking-tight">Akses ditolak</h1>
      <p className="text-muted-foreground">
        Anda tidak memiliki izin untuk membuka halaman ini. Masuk sebagai administrator jika Anda memerlukan area admin.
      </p>
      <Link href="/dashboard" className={buttonClassName()}>
        Kembali ke dasbor
      </Link>
    </div>
  );
}
