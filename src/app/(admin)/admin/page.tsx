import Link from "next/link";
import { requireAdmin } from "@/server/auth/session";

export const metadata = { title: "Administrator" };

export default async function AdminPage() {
  const user = await requireAdmin();
  return <section className="space-y-6"><p className="font-semibold text-primary">Area administrator</p><h1 className="text-3xl font-bold">Selamat datang, {user.name}</h1><p className="text-muted-foreground">Akses administrator Anda telah diverifikasi.</p><div className="rounded-lg border border-border bg-card p-6"><h2 className="text-xl font-semibold">Pengelolaan konten sedang disiapkan</h2><p className="mt-3 text-muted-foreground">Fitur soal, media, dan paket latihan akan tersedia pada tahap berikutnya.</p></div><Link className="inline-flex min-h-11 items-center text-primary underline" href="/dashboard">Lihat dasbor peserta</Link></section>;
}
