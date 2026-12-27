import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { requireUser } from "@/server/auth/session";
import { listPackages } from "@/server/services/content";

export const metadata = pageMetadata({
  title: "Dasbor",
  description: "Dasbor peserta latihan EPS-TOPIK.",
  path: "/dashboard",
  index: false,
});

export default async function DashboardPage() {
  const user = await requireUser();
  const published = await listPackages({ status: "published" });

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <section className="animate-fade-up space-y-8">
        <div className="space-y-3">
          <Badge tone="primary">Peserta</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Selamat datang, {user.name}</h1>
          <p className="text-muted-foreground">Anda masuk sebagai {user.email}.</p>
        </div>

        <div className="surface-card p-6">
          <h2 className="text-xl font-semibold">Paket tersedia</h2>
          {published.length === 0 ? (
            <p className="mt-3 text-muted-foreground">
              Belum ada paket terbit. Administrator sedang menyiapkan soal dan paket latihan.
            </p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {published.map((pack) => (
                <li key={pack.id} className="rounded-xl border border-border p-4">
                  <p className="font-semibold">{pack.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {Number(pack.questionCount)} soal · nilai lulus {pack.config.passingScore}
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Mode latihan dan simulasi ujian aktif pada tahap berikutnya.
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {user.role === "admin" ? (
          <Link href="/admin" className={buttonClassName({ variant: "outline" })}>
            Buka area administrator
          </Link>
        ) : null}
      </section>
    </div>
  );
}
