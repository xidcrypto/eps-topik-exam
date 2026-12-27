import Link from "next/link";
import { FilterBar } from "@/components/admin/data-table";
import { PackagesTable } from "@/components/admin/packages-table";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { listPackages } from "@/server/services/content";

export const metadata = pageMetadata({
  title: "Paket",
  path: "/admin/packages",
  index: false,
});

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function PackagesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = one(params.q) ?? "";
  const status = one(params.status);
  const trash = one(params.trash) === "1";
  const rows = await listPackages({
    q,
    trash,
    status: status === "draft" || status === "published" ? status : undefined,
  });
  const query = {
    q: q || undefined,
    status: status || undefined,
    trash: trash ? "1" : undefined,
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Paket latihan</h1>
          <p className="mt-2 text-muted-foreground">
            {rows.length} paket {trash ? "di sampah" : "aktif"}. Menghapus memindahkan ke sampah dan tidak mengubah ujian yang sudah dimulai.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={trash ? "/admin/packages" : "/admin/packages?trash=1"} className={buttonClassName({ variant: "outline" })}>
            {trash ? "Paket aktif" : "Sampah"}
          </Link>
          {trash ? null : <Link href="/admin/packages/new" className={buttonClassName()}>Paket baru</Link>}
        </div>
      </div>

      <FilterBar
        action="/admin/packages"
        fields={[
          { kind: "text", name: "q", label: "Cari", placeholder: "Judul paket", defaultValue: q },
          {
            kind: "select",
            name: "status",
            label: "Status",
            defaultValue: status ?? "",
            options: [
              { value: "", label: "Semua status" },
              { value: "draft", label: "Draf" },
              { value: "published", label: "Terbit" },
            ],
          },
          {
            kind: "select",
            name: "trash",
            label: "Tampilan",
            defaultValue: trash ? "1" : "",
            options: [
              { value: "", label: "Aktif" },
              { value: "1", label: "Sampah" },
            ],
          },
        ]}
      />

      <PackagesTable
        trash={trash}
        query={query}
        rows={rows.map((row) => ({
          id: row.id,
          title: row.title,
          status: row.status,
          questionCount: Number(row.questionCount),
          passingScore: row.config.passingScore,
          sectionOrder: row.config.sectionOrder.map((section) => (section === "reading" ? "Baca" : "Dengar")).join(" → "),
        }))}
      />
    </section>
  );
}
