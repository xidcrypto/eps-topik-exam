import Link from "next/link";
import { requireUser } from "@/server/auth/session";

export const metadata = { title: "Dasbor" };

export default async function DashboardPage() {
  const user = await requireUser();
  return <section className="space-y-6"><h1 className="text-3xl font-bold">Selamat datang, {user.name}</h1><p className="text-muted-foreground">Anda masuk sebagai {user.email}.</p><div className="rounded-lg border border-border bg-card p-6"><h2 className="text-xl font-semibold">Ruang belajar Anda</h2><p className="mt-3 text-muted-foreground">Belum ada latihan yang tersedia. Paket latihan dan simulasi ujian sedang disiapkan.</p></div>{user.role === "admin" && <Link className="inline-flex min-h-11 items-center text-primary underline" href="/admin">Buka area administrator</Link>}</section>;
}
