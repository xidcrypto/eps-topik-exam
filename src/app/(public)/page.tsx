export default function HomePage() {
  return (
    <section className="space-y-6">
      <p className="text-sm font-semibold uppercase tracking-widest text-primary">Persiapan bahasa Korea</p>
      <h1 className="max-w-2xl text-4xl font-bold leading-tight">Langkah awal menuju kesiapan EPS-TOPIK.</h1>
      <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">Ruang belajar mandiri untuk calon pekerja Indonesia. Latih kemampuan membaca dan mendengarkan bahasa Korea dengan terarah.</p>
      <div className="rounded-lg border border-border bg-card p-6 text-card-foreground">
        <h2 className="text-xl font-semibold">Mulai dari akun belajar Anda</h2>
        <p className="mt-3 leading-relaxed text-muted-foreground">Masuk atau periksa ketersediaan pendaftaran. Paket latihan dan simulasi ujian sedang disiapkan.</p>
        <div className="mt-5 flex flex-wrap gap-3"><Link className="inline-flex min-h-12 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground" href="/login">Masuk</Link><Link className="inline-flex min-h-12 items-center rounded-lg border border-border px-5" href="/register">Daftar akun</Link></div>
      </div>
    </section>
  );
}
import Link from "next/link";

