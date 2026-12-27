"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { buttonClassName } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Route error", error.digest ?? error.message);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <section className="surface-card animate-fade-up space-y-5 p-8 text-center sm:text-left">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive sm:mx-0">
          <AlertTriangle className="h-6 w-6" aria-hidden />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Terjadi kesalahan</h1>
          <p className="text-muted-foreground leading-relaxed">
            Halaman gagal dimuat. Coba muat ulang atau kembali beberapa saat lagi. Jika masalah berlanjut, hubungi
            administrator.
          </p>
          {error.digest ? (
            <p className="text-xs text-muted-foreground">Kode referensi: {error.digest}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap justify-center gap-3 sm:justify-start">
          <button type="button" className={buttonClassName()} onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden />
            Coba lagi
          </button>
          <Link href="/" className={buttonClassName({ variant: "outline" })}>
            Ke beranda
          </Link>
        </div>
      </section>
    </div>
  );
}
