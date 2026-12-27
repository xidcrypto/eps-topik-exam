import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { formatInTimeZone } from "@/lib/datetime";
import { pageMetadata } from "@/lib/seo";
import { listAnnouncementsAdmin } from "@/server/services/announcements";
import { getSettingsGroup } from "@/server/services/settings";
import { AnnouncementStatusButtons } from "@/components/admin/announcement-status-buttons";

export const metadata = pageMetadata({
  title: "Pengumuman",
  path: "/admin/announcements",
  index: false,
});

export default async function AdminAnnouncementsPage() {
  const [rows, general] = await Promise.all([listAnnouncementsAdmin(), getSettingsGroup("general")]);
  const tz = general.timezone;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <Badge tone="primary">Konten</Badge>
          <h1 className="text-3xl font-bold tracking-tight">Pengumuman</h1>
          <p className="text-muted-foreground">
            Jadwalkan, terbitkan, atau sembunyikan banner di beranda. Teks di Pengaturan → Konten tetap
            sebagai catatan tambahan opsional.
          </p>
        </div>
        <Link href="/admin/announcements/new" className={buttonClassName()}>
          Buat pengumuman
        </Link>
      </div>

      <div className="surface-card overflow-x-auto p-4">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="py-2 pr-2 font-medium">Judul</th>
              <th className="py-2 pr-2 font-medium">Status</th>
              <th className="py-2 pr-2 font-medium">Jadwal</th>
              <th className="py-2 pr-2 font-medium">Diperbarui</th>
              <th className="py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-muted-foreground">
                  Belum ada pengumuman.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-b border-border/70 align-top">
                  <td className="py-3 pr-2">
                    <div className="font-medium">{row.title}</div>
                    <div className="line-clamp-2 text-xs text-muted-foreground">{row.body}</div>
                  </td>
                  <td className="py-3 pr-2">{row.status}</td>
                  <td className="py-3 pr-2 text-xs">
                    <div>Mulai: {formatInTimeZone(row.startsAt, tz)}</div>
                    <div>Akhir: {formatInTimeZone(row.endsAt, tz)}</div>
                  </td>
                  <td className="py-3 pr-2 text-xs">{formatInTimeZone(row.updatedAt, tz)}</td>
                  <td className="py-3">
                    <div className="flex flex-col items-end gap-2">
                      <Link
                        href={`/admin/announcements/${row.id}`}
                        className={buttonClassName({ variant: "ghost", size: "sm" })}
                      >
                        Edit
                      </Link>
                      <AnnouncementStatusButtons id={row.id} status={row.status} />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
