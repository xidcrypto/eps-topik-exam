import Link from "next/link";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { deletePackageAction } from "@/server/actions/content";
import { listPackages } from "@/server/services/content";

export const metadata = pageMetadata({
  title: "Paket",
  path: "/admin/packages",
  index: false,
});

export default async function PackagesPage() {
  const rows = await listPackages();
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Paket latihan</h1>
          <p className="mt-2 text-muted-foreground">Durasi, urutan bagian, dan nilai lulus disimpan di konfigurasi paket.</p>
        </div>
        <Link href="/admin/packages/new" className={buttonClassName()}>Paket baru</Link>
      </div>
      <div className="grid gap-4">
        {rows.length === 0 ? (
          <p className="rounded-2xl border border-border p-8 text-muted-foreground">Belum ada paket.</p>
        ) : rows.map((row) => (
          <article key={row.id} className="surface-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-semibold">{row.title}</h2>
                <Badge tone={row.status === "published" ? "success" : "default"}>
                  {row.status === "published" ? "Terbit" : "Draf"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {Number(row.questionCount)} soal · lulus {row.config.passingScore} ·{" "}
                {row.config.sectionOrder.map((section) => section === "reading" ? "baca" : "dengar").join(" → ")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/admin/packages/${row.id}`} className={buttonClassName({ variant: "outline", size: "sm" })}>Edit</Link>
              <ConfirmSubmit
                action={deletePackageAction}
                fields={{ id: row.id }}
                label="Hapus"
                message={`Hapus paket “${row.title}”?`}
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
