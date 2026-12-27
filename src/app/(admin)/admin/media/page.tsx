import Link from "next/link";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { CopyId } from "@/components/admin/copy-id";
import { FilterBar } from "@/components/admin/data-table";
import { MediaUploader } from "@/components/admin/media-uploader";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { deleteMediaAction } from "@/server/actions/content";
import { countUnusedMedia, listMedia } from "@/server/services/media";

export const metadata = pageMetadata({
  title: "Media",
  path: "/admin/media",
  index: false,
});

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function MediaPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const type = one(params.type);
  const unused = one(params.unused) === "1";
  const trash = one(params.trash) === "1";
  const [rows, unusedCount] = await Promise.all([
    listMedia({
      type: type === "image" || type === "audio" ? type : undefined,
      unused,
      trash,
      limit: 100,
    }),
    countUnusedMedia(),
  ]);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Media</h1>
          <p className="mt-2 text-muted-foreground">
            {unusedCount} berkas tidak terpakai. Audio dimulai dari ketukan, tidak diputar otomatis.
          </p>
        </div>
        <Link href={trash ? "/admin/media" : "/admin/media?trash=1"} className={buttonClassName({ variant: "outline" })}>
          {trash ? "Media aktif" : "Sampah"}
        </Link>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <MediaUploader accept="image/jpeg,image/png,image/webp" label="Unggah gambar" />
        <MediaUploader accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4" label="Unggah audio" />
      </div>
      <FilterBar
        action="/admin/media"
        fields={[
          {
            kind: "select",
            name: "type",
            label: "Jenis",
            defaultValue: type ?? "",
            options: [
              { value: "", label: "Semua" },
              { value: "image", label: "Gambar" },
              { value: "audio", label: "Audio" },
            ],
          },
          {
            kind: "select",
            name: "unused",
            label: "Pemakaian",
            defaultValue: unused ? "1" : "",
            options: [
              { value: "", label: "Semua" },
              { value: "1", label: "Tidak terpakai" },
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
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-sm text-muted-foreground">
          {trash ? "Sampah media kosong." : unused ? "Tidak ada berkas yang tidak terpakai." : "Belum ada media."}
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((row) => (
            <article key={row.id} className="space-y-3 rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{row.originalName}</p>
                  <p className="break-all text-xs text-muted-foreground">{row.id}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone={row.type === "image" ? "primary" : "warning"}>{row.type === "image" ? "Gambar" : "Audio"}</Badge>
                  <Badge tone={row.unused ? "warning" : "success"}>{row.unused ? "Tidak terpakai" : `${row.uses} tautan`}</Badge>
                </div>
              </div>
              {row.type === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/media/${row.id}`} alt={row.originalName} className="max-h-40 w-full rounded-xl border border-border object-contain" />
              ) : (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Pemutar audio</p>
                  <audio controls preload="none" className="w-full" src={`/api/media/${row.id}`}>
                    Browser tidak mendukung audio.
                  </audio>
                </div>
              )}
              <p className="text-xs text-muted-foreground">{formatBytes(row.size)} · {row.mime}</p>
              <div className="flex flex-wrap items-center gap-2">
                <CopyId id={row.id} />
                {trash || row.unused ? (
                  <ConfirmSubmit
                    action={deleteMediaAction}
                    fields={{ id: row.id, restore: trash ? "1" : "" }}
                    label={trash ? "Pulihkan" : "Hapus"}
                    variant={trash ? "outline" : "danger"}
                    message={trash ? "Pulihkan berkas ini dari sampah?" : "Pindahkan berkas yang tidak terpakai ke sampah?"}
                  />
                ) : (
                  <p className="text-xs text-muted-foreground">Masih dipakai. Lepas tautan sebelum menghapus.</p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
