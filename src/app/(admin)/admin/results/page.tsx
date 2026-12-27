import Link from "next/link";
import { ExportLinks } from "@/components/admin/export-links";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { formatInTimeZone } from "@/lib/datetime";
import { pageMetadata } from "@/lib/seo";
import { listAdminAttempts } from "@/server/services/admin-reports";

export const metadata = pageMetadata({
  title: "Hasil ujian",
  path: "/admin/results",
  index: false,
});

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminResultsPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const page = Number(first(sp.page) ?? "1") || 1;
  const data = await listAdminAttempts({
    page,
    pageSize: 20,
    q: first(sp.q),
    packageId: first(sp.packageId),
    mode: first(sp.mode) as "simulation" | "practice" | undefined,
    result: (first(sp.result) as "pass" | "fail" | "all" | undefined) ?? "all",
    status: (first(sp.status) as "submitted" | "expired" | "in_progress" | "all" | undefined) ?? "all",
    from: first(sp.from),
    to: first(sp.to),
  });
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <Badge tone="primary">Hasil</Badge>
        <h1 className="text-3xl font-bold tracking-tight">Hasil ujian</h1>
        <p className="text-muted-foreground">
          {data.total} percobaan · filter & peringkat dari data nyata
        </p>
      </div>

      <form method="get" className="surface-card grid gap-3 p-4 md:grid-cols-3 lg:grid-cols-6">
        <div className="space-y-1 lg:col-span-2">
          <Label htmlFor="q">Cari</Label>
          <Input id="q" name="q" defaultValue={first(sp.q) ?? ""} placeholder="Nama, email, paket" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="packageId">Paket</Label>
          <Select id="packageId" name="packageId" defaultValue={first(sp.packageId) ?? ""}>
            <option value="">Semua</option>
            {data.packageOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="mode">Mode</Label>
          <Select id="mode" name="mode" defaultValue={first(sp.mode) ?? ""}>
            <option value="">Semua</option>
            <option value="simulation">Simulasi</option>
            <option value="practice">Latihan</option>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="result">Hasil</Label>
          <Select id="result" name="result" defaultValue={first(sp.result) ?? "all"}>
            <option value="all">Semua</option>
            <option value="pass">Lulus</option>
            <option value="fail">Tidak lulus</option>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="from">Dari</Label>
          <Input id="from" name="from" type="date" defaultValue={data.range.startKey} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="to">Sampai</Label>
          <Input id="to" name="to" type="date" defaultValue={data.range.endKey} />
        </div>
        <div className="flex items-end gap-2 md:col-span-3 lg:col-span-6">
          <button type="submit" className={buttonClassName({ size: "sm" })}>
            Filter
          </button>
          <ExportLinks
            kind="attempts"
            params={{
              from: data.range.startKey,
              to: data.range.endKey,
              q: first(sp.q),
              packageId: first(sp.packageId),
              mode: first(sp.mode),
              result: first(sp.result),
            }}
          />
        </div>
      </form>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="surface-card overflow-x-auto p-4">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 pr-2 font-medium">Anggota</th>
                <th className="py-2 pr-2 font-medium">Paket</th>
                <th className="py-2 pr-2 font-medium">Skor</th>
                <th className="py-2 pr-2 font-medium">Status</th>
                <th className="py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {data.rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-muted-foreground">
                    Tidak ada hasil untuk filter ini.
                  </td>
                </tr>
              ) : (
                data.rows.map((row) => (
                  <tr key={row.id} className="border-b border-border/70">
                    <td className="py-2 pr-2">
                      <div className="font-medium">{row.userName}</div>
                      <div className="text-xs text-muted-foreground">{row.userEmail}</div>
                    </td>
                    <td className="py-2 pr-2">
                      <div>{row.packageTitle}</div>
                      <div className="text-xs text-muted-foreground">{row.mode}</div>
                    </td>
                    <td className="py-2 pr-2">
                      {row.total != null ? (
                        <>
                          <div className="font-semibold">
                            {row.total}
                            {row.maxTotal != null ? ` / ${row.maxTotal}` : ""}
                          </div>
                          <div className="text-xs">{row.passed ? "Lulus" : "Tidak lulus"}</div>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-2 pr-2">
                      <div>{row.status}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatInTimeZone(row.startedAt, data.range.timeZone)}
                      </div>
                    </td>
                    <td className="py-2 text-right">
                      <Link href={`/admin/results/${row.id}`} className={buttonClassName({ variant: "ghost", size: "sm" })}>
                        Detail
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {page > 1 ? (
              <Link
                className={buttonClassName({ variant: "outline", size: "sm" })}
                href={`/admin/results?page=${page - 1}&from=${data.range.startKey}&to=${data.range.endKey}&q=${encodeURIComponent(first(sp.q) ?? "")}`}
              >
                Sebelumnya
              </Link>
            ) : null}
            <span className="text-sm text-muted-foreground">
              Halaman {page} / {totalPages}
            </span>
            {page < totalPages ? (
              <Link
                className={buttonClassName({ variant: "outline", size: "sm" })}
                href={`/admin/results?page=${page + 1}&from=${data.range.startKey}&to=${data.range.endKey}&q=${encodeURIComponent(first(sp.q) ?? "")}`}
              >
                Berikutnya
              </Link>
            ) : null}
          </div>
        </div>

        <div className="surface-card p-4">
          <h2 className="text-lg font-semibold">Peringkat simulasi</h2>
          <ol className="mt-3 space-y-2 text-sm">
            {data.ranking.length === 0 ? (
              <li className="text-muted-foreground">Belum ada skor simulasi pada filter ini.</li>
            ) : (
              data.ranking.map((row) => (
                <li key={row.attemptId} className="flex items-start justify-between gap-2 border-b border-border/60 pb-2">
                  <div>
                    <span className="font-semibold">#{row.rank}</span> {row.userName}
                    <div className="text-xs text-muted-foreground">{row.packageTitle}</div>
                  </div>
                  <div className="text-right font-semibold">{row.total}</div>
                </li>
              ))
            )}
          </ol>
        </div>
      </div>
    </section>
  );
}
