"use client";

import { Button } from "@/components/ui/button";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="surface-card space-y-3 p-6">
      <h1 className="text-xl font-semibold">Gagal memuat data</h1>
      <p className="text-sm text-muted-foreground">
        Angka tidak dapat diambil dari basis data. Tidak ada data contoh yang ditampilkan.
      </p>
      <Button type="button" onClick={reset}>
        Coba lagi
      </Button>
    </section>
  );
}
