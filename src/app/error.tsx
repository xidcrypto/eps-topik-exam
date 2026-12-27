"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <section className="space-y-5"><h1 className="text-3xl font-bold">Terjadi kesalahan</h1><p>Halaman belum dapat ditampilkan. Silakan coba lagi.</p><button className="min-h-11 rounded-lg bg-primary px-5 text-primary-foreground" onClick={reset}>Coba lagi</button></section>;
}
