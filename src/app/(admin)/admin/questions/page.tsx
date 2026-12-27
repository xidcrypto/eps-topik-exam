import Link from "next/link";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { pageMetadata } from "@/lib/seo";
import { deleteQuestionAction, setQuestionStatusAction } from "@/server/actions/content";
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
  const status = one(params.status) as "draft" | "published" | undefined;
  const section = one(params.section) as "reading" | "listening" | undefined;
  const page = Number(one(params.page) ?? "1") || 1;
  const result = await listQuestions({
    q,
    status: status === "draft" || status === "published" ? status : undefined,
    section: section === "reading" || section === "listening" ? section : undefined,
    page,
  });
  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Soal</h1>
          <p className="mt-2 text-muted-foreground">{result.total} soal terdaftar. Teks dirender plain text.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/questions/import" className={buttonClassName({ variant: "outline" })}>Impor CSV</Link>
          <Link href="/admin/questions/new" className={buttonClassName()}>Soal baru</Link>
        </div>
      </div>

      <form className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input name="q" defaultValue={q} placeholder="Cari prompt atau kategori" />
        <Select name="status" defaultValue={status ?? ""}>
          <option value="">Semua status</option>
          <option value="draft">Draf</option>
          <option value="published">Terbit</option>
        </Select>
        <Select name="section" defaultValue={section ?? ""}>
          <option value="">Semua bagian</option>
          <option value="reading">Membaca</option>
          <option value="listening">Mendengar</option>
        </Select>
        <button type="submit" className={buttonClassName({ variant: "secondary" })}>Filter</button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3">Soal</th>
              <th className="px-4 py-3">Bagian</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Media</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {result.rows.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-10 text-muted-foreground">Belum ada soal.</td></tr>
            ) : result.rows.map((row) => (
              <tr key={row.id} className="border-t border-border align-top">
                <td className="max-w-md px-4 py-3">
                  <Link href={`/admin/questions/${row.id}`} className="font-medium hover:underline">{row.prompt.slice(0, 120)}</Link>
                  <p className="mt-1 text-xs text-muted-foreground">{row.categoryName}</p>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={row.section === "reading" ? "primary" : "warning"}>
                    {row.section === "reading" ? "Baca" : "Dengar"}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={row.status === "published" ? "success" : "default"}>
                    {row.status === "published" ? "Terbit" : "Draf"}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">
                  {row.hasImage ? "Gambar " : ""}
                  {row.hasAudio ? "Audio" : ""}
                  {!row.hasImage && !row.hasAudio ? "—" : ""}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/admin/questions/${row.id}`} className={buttonClassName({ variant: "outline", size: "sm" })}>Edit</Link>
                    <ConfirmSubmit
                      action={setQuestionStatusAction}
                      fields={{
                        id: row.id,
                        status: row.status === "published" ? "draft" : "published",
                      }}
                      label={row.status === "published" ? "Jadikan draf" : "Terbitkan"}
                      variant="secondary"
                      message={row.status === "published" ? "Ubah soal ini menjadi draf?" : "Terbitkan soal ini?"}
                    />
                    <ConfirmSubmit
                      action={deleteQuestionAction}
                      fields={{ id: row.id }}
                      label="Hapus"
                      message="Hapus soal ini secara permanen?"
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 ? (
        <div className="flex flex-wrap items-center gap-3">
          {page > 1 ? (
            <Link
              className={buttonClassName({ variant: "outline", size: "sm" })}
              href={`/admin/questions?page=${page - 1}&q=${encodeURIComponent(q)}&status=${status ?? ""}&section=${section ?? ""}`}
            >
              Sebelumnya
            </Link>
          ) : null}
          <p className="text-sm text-muted-foreground">Halaman {page} / {totalPages}</p>
          {page < totalPages ? (
            <Link
              className={buttonClassName({ variant: "outline", size: "sm" })}
              href={`/admin/questions?page=${page + 1}&q=${encodeURIComponent(q)}&status=${status ?? ""}&section=${section ?? ""}`}
            >
              Berikutnya
            </Link>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
