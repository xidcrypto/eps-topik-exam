import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { getAdminContentStats } from "@/server/services/content";

export default async function AdminHomePage() {
  const stats = await getAdminContentStats();
  const cards = [
    { label: "Soal", value: stats.questions, hint: `${stats.publishedQuestions} terbit`, href: "/admin/questions" },
    { label: "Paket", value: stats.packages, hint: `${stats.publishedPackages} terbit`, href: "/admin/packages" },
    { label: "Kategori", value: stats.categories, hint: "Membaca & mendengar", href: "/admin/categories" },
    { label: "Media", value: stats.media, hint: "Gambar & audio", href: "/admin/media" },
  ];

  return (
    <section className="space-y-8">
      <div className="space-y-2">
        <Badge tone="primary">Area administrator</Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Kelola konten latihan</h1>
        <p className="max-w-2xl text-muted-foreground">
          Buat kategori, unggah media, susun soal draf/terbit, impor CSV, dan rakit paket ujian. Semua angka di bawah berasal dari basis data.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.href} href={card.href} className="surface-card block p-5 transition hover:-translate-y-0.5 hover:border-primary/40">
            <p className="text-sm text-muted-foreground">{card.label}</p>
            <p className="mt-2 text-3xl font-bold">{card.value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{card.hint}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="surface-card p-6">
          <h2 className="text-xl font-semibold">Mulai cepat</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/admin/questions/new" className={buttonClassName()}>Soal baru</Link>
            <Link href="/admin/packages/new" className={buttonClassName({ variant: "secondary" })}>Paket baru</Link>
            <Link href="/admin/questions/import" className={buttonClassName({ variant: "outline" })}>Impor CSV</Link>
          </div>
        </div>
        <div className="surface-card p-6">
          <h2 className="text-xl font-semibold">Catatan integritas</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Kunci jawaban dan penjelasan tidak dikirim ke peserta sebelum ujian selesai. Media dilayani lewat API terautentikasi dengan dukungan Range untuk Safari iPhone.
          </p>
        </div>
      </div>
    </section>
  );
}
