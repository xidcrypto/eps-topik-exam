import { DateRangeFilter } from "@/components/admin/date-range-filter";
import { PurgeVisitorsButton } from "@/components/admin/purge-visitors-button";
import { Badge } from "@/components/ui/badge";
import { formatInTimeZone } from "@/lib/datetime";
import { pageMetadata } from "@/lib/seo";
import { resolveDateRange } from "@/server/services/admin-reports";
import { getSettingsGroup } from "@/server/services/settings";
import { getVisitorDashboard, listRecentPageViews } from "@/server/services/visitors";

export const metadata = pageMetadata({
  title: "Pengunjung",
  path: "/admin/visitors",
  index: false,
});

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function BarList({
  title,
  items,
  labelKey,
}: {
  title: string;
  items: Array<{ total: number } & Record<string, string | number>>;
  labelKey: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.total));
  return (
    <div className="surface-card p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="mt-4 space-y-3">
        {items.length === 0 ? (
          <li className="text-sm text-muted-foreground">Belum ada data.</li>
        ) : (
          items.map((item) => (
            <li key={String(item[labelKey])}>
              <div className="mb-1 flex justify-between gap-2 text-sm">
                <span className="truncate font-medium">{String(item[labelKey])}</span>
                <span className="text-muted-foreground">{item.total}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary/80"
                  style={{ width: `${(item.total / max) * 100}%` }}
                />
              </div>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

export default async function AdminVisitorsPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const range = await resolveDateRange({ from: first(sp.from), to: first(sp.to), days: 13 });
  const [dash, recent, visitorsSettings] = await Promise.all([
    getVisitorDashboard(range),
    listRecentPageViews(40),
    getSettingsGroup("visitors"),
  ]);
  const maxViews = Math.max(1, ...dash.trend.map((t) => t.pageViews));

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <Badge tone="primary">Pengunjung</Badge>
        <h1 className="text-3xl font-bold tracking-tight">Statistik pengunjung</h1>
        <p className="max-w-2xl text-muted-foreground">
          IP mentah tidak disimpan — hanya hash harian. Bot diabaikan. Data mentah dihapus setelah{" "}
          {visitorsSettings.retentionDays} hari; agregat harian tetap. Pelacakan:{" "}
          {visitorsSettings.trackingEnabled ? "aktif" : "nonaktif"} (ubah di Pengaturan).
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <DateRangeFilter action="/admin/visitors" from={range.startKey} to={range.endKey} />
        <PurgeVisitorsButton />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Tayangan", value: dash.pageViews },
          { label: "Pengunjung unik", value: dash.uniqueVisitors },
          { label: "Online 5 menit", value: dash.onlineLast5Min },
          {
            label: "Zona waktu",
            value: range.timeZone,
          },
        ].map((card) => (
          <div key={card.label} className="surface-card p-5">
            <p className="text-sm text-muted-foreground">{card.label}</p>
            <p className="mt-2 text-2xl font-bold">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="surface-card space-y-4 p-5">
        <h2 className="text-lg font-semibold">Tren tayangan</h2>
        <div className="flex h-36 items-end gap-1 overflow-x-auto pb-6">
          {dash.trend.map((point) => (
            <div key={point.date} className="flex min-w-[1.75rem] flex-1 flex-col items-center gap-1">
              <div
                className="w-full rounded-t bg-primary/80"
                style={{ height: `${Math.max(4, (point.pageViews / maxViews) * 100)}%` }}
                title={`${point.date}: ${point.pageViews} tayangan · ${point.uniqueVisitors} unik`}
              />
              <span className="origin-top-left rotate-[-55deg] whitespace-nowrap text-[10px] text-muted-foreground">
                {point.date.slice(5)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <BarList title="Halaman teratas" items={dash.topPages} labelKey="path" />
        <BarList title="Perujuk" items={dash.referrers} labelKey="referrer" />
        <BarList title="Perangkat" items={dash.devices} labelKey="device" />
        <BarList title="Browser" items={dash.browsers} labelKey="browser" />
      </div>

      <div className="surface-card overflow-x-auto p-5">
        <h2 className="text-lg font-semibold">Kunjungan terbaru (hash dipotong)</h2>
        <table className="mt-4 w-full min-w-[40rem] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="py-2 pr-2 font-medium">Waktu</th>
              <th className="py-2 pr-2 font-medium">Path</th>
              <th className="py-2 pr-2 font-medium">Perangkat</th>
              <th className="py-2 pr-2 font-medium">Browser</th>
              <th className="py-2 pr-2 font-medium">Perujuk</th>
              <th className="py-2 font-medium">Visitor</th>
            </tr>
          </thead>
          <tbody>
            {recent.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-muted-foreground">
                  Belum ada kunjungan terekam.
                </td>
              </tr>
            ) : (
              recent.map((row) => (
                <tr key={row.id} className="border-b border-border/70">
                  <td className="py-2 pr-2 whitespace-nowrap">
                    {formatInTimeZone(row.createdAt, range.timeZone)}
                  </td>
                  <td className="py-2 pr-2 font-medium">{row.path}</td>
                  <td className="py-2 pr-2">{row.device}</td>
                  <td className="py-2 pr-2">{row.browser}</td>
                  <td className="py-2 pr-2">{row.referrer ?? "—"}</td>
                  <td className="py-2 font-mono text-xs">{row.visitorHashPrefix}…</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
