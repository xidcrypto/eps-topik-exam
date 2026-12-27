import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { buttonClassName } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <section className="surface-card animate-fade-up space-y-5 p-8 text-center sm:text-left">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary sm:mx-0">
          <FileQuestion className="h-6 w-6" aria-hidden />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">404</p>
          <h1 className="text-3xl font-bold tracking-tight">Halaman tidak ditemukan</h1>
          <p className="text-muted-foreground leading-relaxed">
            Tautan mungkin salah atau konten sudah dipindahkan. Kembali ke beranda atau buka dasbor jika Anda sudah
            masuk.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3 sm:justify-start">
          <Link href="/" className={buttonClassName()}>
            Ke beranda
          </Link>
          <Link href="/dashboard" className={buttonClassName({ variant: "outline" })}>
            Dasbor
          </Link>
        </div>
      </section>
    </div>
  );
}
