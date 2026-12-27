import Link from "next/link";
import { ExportLinks } from "@/components/admin/export-links";
import { FilterBar } from "@/components/admin/data-table";
import { QuestionsTable } from "@/components/admin/questions-table";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { listQuestions } from "@/server/services/content";

export const metadata = pageMetadata({
  title: "Soal",
  path: "/admin/questions",
  index: false,
});

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function QuestionsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = one(params.q) ?? "";
  const status = one(params.status);
  const section = one(params.section);
  const sort = one(params.sort);
  const dir = one(params.dir) === "asc" ? "asc" : "desc";
  const trash = one(params.trash) === "1";
  const page = Number(one(params.page) ?? "1") || 1;
  const result = await listQuestions({
    q,
    status: status === "draft" || status === "published" ? status : undefined,
    section: section === "reading" || section === "listening" ? section : undefined,
    sort: sort === "prompt" || sort === "status" || sort === "updated" ? sort : undefined,
    dir,
    trash,
    page,
  });
  const query = {
    q: q || undefined,
    status: status || undefined,
    section: section || undefined,
    sort: sort || undefined,
    dir: one(params.dir) || undefined,
    trash: trash ? "1" : undefined,
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Soal</h1>
          <p className="mt-2 text-muted-foreground">
            {result.total} soal {trash ? "di sampah" : "terdaftar"}. Teks dirender plain text.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={trash ? "/admin/questions" : "/admin/questions?trash=1"} className={buttonClassName({ variant: "outline" })}>
            {trash ? "Soal aktif" : "Sampah"}
          </Link>
          <Link href="/admin/questions/import" className={buttonClassName({ variant: "outline" })}>Impor</Link>
          <Link href="/admin/questions/new" className={buttonClassName()}>Soal baru</Link>
        </div>
      </div>

      <FilterBar
        action="/admin/questions"
        extras={
          <ExportLinks
            kind="questions"
            params={{
              q,
              section,
              questionStatus: status,
              trash: trash ? "1" : undefined,
            }}
          />
        }
        fields={[
          { kind: "text", name: "q", label: "Cari", placeholder: "Prompt atau kategori", defaultValue: q },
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
            name: "section",
            label: "Bagian",
            defaultValue: section ?? "",
            options: [
              { value: "", label: "Semua bagian" },
              { value: "reading", label: "Membaca" },
              { value: "listening", label: "Mendengar" },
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

      <QuestionsTable
        rows={result.rows}
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        query={query}
        sort={sort}
        dir={dir}
        trash={trash}
      />
    </section>
  );
}
