"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { buttonClassName } from "@/components/ui/button";

export function RouteError({
  error,
  reset,
  title = "Terjadi kesalahan",
  body = "Halaman gagal dimuat. Coba lagi, atau kembali ke beranda.",
}: {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
  body?: string;
}) {
  useEffect(() => {
    console.error("Route error", error.digest ?? error.message);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <section className="surface-card space-y-5 p-8 text-center sm:text-left">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive sm:mx-0">
          <AlertTriangle className="h-6 w-6" aria-hidden />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="text-muted-foreground leading-relaxed">{body}</p>
          {error.digest ? <p className="text-xs text-muted-foreground">Kode referensi: {error.digest}</p> : null}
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
