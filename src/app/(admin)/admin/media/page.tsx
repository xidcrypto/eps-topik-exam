import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { MediaUploader } from "@/components/admin/media-uploader";
import { Badge } from "@/components/ui/badge";
import { pageMetadata } from "@/lib/seo";
import { deleteMediaAction } from "@/server/actions/content";
import { listMedia } from "@/server/services/media";

export const metadata = pageMetadata({
  title: "Media",
  path: "/admin/media",
  index: false,
});

function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function MediaPage() {
  const rows = await listMedia(undefined, 100);
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Media</h1>
        <p className="mt-2 text-muted-foreground">Unggah gambar/audio ke penyimpanan privat. Disajikan lewat API sesi.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <MediaUploader accept="image/jpeg,image/png,image/webp" label="Unggah gambar" />
        <MediaUploader accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4" label="Unggah audio" />
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Jenis</th>
              <th className="px-4 py-3">Ukuran</th>
              <th className="px-4 py-3">Pratinjau</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-muted-foreground">Belum ada media.</td></tr>
            ) : rows.map((row) => (
              <tr key={row.id} className="border-t border-border align-top">
                <td className="px-4 py-3">
                  <p className="font-medium">{row.originalName}</p>
                  <p className="break-all text-xs text-muted-foreground">{row.id}</p>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={row.type === "image" ? "primary" : "warning"}>{row.type}</Badge>
                  <p className="mt-1 text-xs text-muted-foreground">{row.mime}</p>
                </td>
                <td className="px-4 py-3">{formatBytes(row.size)}</td>
                <td className="px-4 py-3">
                  {row.type === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/media/${row.id}`} alt="" className="h-16 w-16 rounded-lg border border-border object-cover" />
                  ) : (
                    <audio controls preload="none" className="max-w-[14rem]" src={`/api/media/${row.id}`}>Audio</audio>
                  )}
                </td>
                <td className="px-4 py-3">
                  <ConfirmSubmit
                    action={deleteMediaAction}
                    fields={{ id: row.id }}
                    label="Hapus"
                    message="Hapus media ini? Gagal jika masih dipakai soal."
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
