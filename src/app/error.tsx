"use client";

import { useEffect } from "react";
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
      <section className="surface-card space-y-5 p-8">
        <h1 className="text-3xl font-bold">Terjadi kesalahan</h1>
        <p className="text-muted-foreground">Halaman gagal dimuat. Coba muat ulang atau kembali beberapa saat lagi.</p>
        <button type="button" className={buttonClassName()} onClick={reset}>
          Coba lagi
        </button>
      </section>
    </div>
  );
}
