import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { formatInTimeZone } from "@/lib/datetime";
import { pageMetadata } from "@/lib/seo";
import { listActivityLogs } from "@/server/services/activity";

export const metadata = pageMetadata({
  title: "Log aktivitas",
  path: "/admin/activity",
  index: false,
});

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminActivityPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const page = Number(first(sp.page) ?? "1") || 1;
  const data = await listActivityLogs({
    page,
    pageSize: 30,
    q: first(sp.q),
    action: first(sp.action),
    from: first(sp.from),
    to: first(sp.to),
  });
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <Badge tone="primary">Audit</Badge>
        <h1 className="text-3xl font-bold tracking-tight">Log aktivitas</h1>
        <p className="text-muted-foreground">
          {data.total} entri · siapa melakukan apa dan kapan (zona {data.range.timeZone})
        </p>
      </div>

      <form method="get" className="surface-card flex flex-wrap items-end gap-3 p-4">
        <div className="space-y-1">
          <Label htmlFor="q">Cari</Label>
          <Input id="q" name="q" defaultValue={first(sp.q) ?? ""} placeholder="Aksi, target, email" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="action">Aksi (awalan)</Label>
          <Input id="action" name="action" defaultValue={first(sp.action) ?? ""} placeholder="member." />
        </div>
        <div className="space-y-1">
          <Label htmlFor="from">Dari</Label>
          <Input id="from" name="from" type="date" defaultValue={data.range.startKey} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="to">Sampai</Label>
          <Input id="to" name="to" type="date" defaultValue={data.range.endKey} />
        </div>
        <button type="submit" className={buttonClassName({ size: "sm" })}>
          Filter
        </button>
      </form>

      <div className="surface-card overflow-x-auto p-4">
        <table className="w-full min-w-[48rem] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="py-2 pr-2 font-medium">Waktu</th>
              <th className="py-2 pr-2 font-medium">Aktor</th>
              <th className="py-2 pr-2 font-medium">Aksi</th>
              <th className="py-2 pr-2 font-medium">Target</th>
              <th className="py-2 font-medium">Meta</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-muted-foreground">
                  Tidak ada log pada filter ini.
                </td>
              </tr>
            ) : (
              data.rows.map((row) => (
                <tr key={row.id} className="border-b border-border/70 align-top">
                  <td className="py-2 pr-2 whitespace-nowrap">
                    {formatInTimeZone(row.createdAt, data.range.timeZone)}
                  </td>
                  <td className="py-2 pr-2">
                    {row.actor ? (
                      <>
                        <div className="font-medium">{row.actor.name}</div>
                        <div className="text-xs text-muted-foreground">{row.actor.email}</div>
                      </>
                    ) : (
                      <span className="text-muted-foreground">Sistem</span>
                    )}
                  </td>
                  <td className="py-2 pr-2 font-mono text-xs">{row.action}</td>
                  <td className="py-2 pr-2 break-all">{row.target}</td>
                  <td className="py-2">
                    {row.meta ? (
                      <pre className="max-w-xs overflow-x-auto whitespace-pre-wrap break-all text-xs text-muted-foreground">
                        {JSON.stringify(row.meta)}
                      </pre>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          Halaman {page} / {totalPages}
          {page > 1 ? (
            <Link
              className={buttonClassName({ variant: "outline", size: "sm" })}
              href={`/admin/activity?page=${page - 1}&from=${data.range.startKey}&to=${data.range.endKey}&q=${encodeURIComponent(first(sp.q) ?? "")}&action=${encodeURIComponent(first(sp.action) ?? "")}`}
            >
              Sebelumnya
            </Link>
          ) : null}
          {page < totalPages ? (
            <Link
              className={buttonClassName({ variant: "outline", size: "sm" })}
              href={`/admin/activity?page=${page + 1}&from=${data.range.startKey}&to=${data.range.endKey}&q=${encodeURIComponent(first(sp.q) ?? "")}&action=${encodeURIComponent(first(sp.action) ?? "")}`}
            >
              Berikutnya
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
