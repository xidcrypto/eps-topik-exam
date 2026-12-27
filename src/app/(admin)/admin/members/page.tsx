import Link from "next/link";
import { ExportLinks } from "@/components/admin/export-links";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { formatInTimeZone } from "@/lib/datetime";
import { pageMetadata } from "@/lib/seo";
import { getSettingsGroup } from "@/server/services/settings";
import { listMembers } from "@/server/services/admin-reports";

export const metadata = pageMetadata({
  title: "Anggota",
  path: "/admin/members",
  index: false,
});

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AdminMembersPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const page = Number(first(sp.page) ?? "1") || 1;
  const [data, general] = await Promise.all([
    listMembers({
      page,
      pageSize: 20,
      q: first(sp.q),
      active: (first(sp.active) as "all" | "yes" | "no" | undefined) ?? "all",
      role: (first(sp.role) as "all" | "member" | "admin" | undefined) ?? "all",
    }),
    getSettingsGroup("general"),
  ]);
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const tz = general.timezone;

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <Badge tone="primary">Anggota</Badge>
        <h1 className="text-3xl font-bold tracking-tight">Anggota & admin</h1>
        <p className="text-muted-foreground">{data.total} akun</p>
      </div>

      <form method="get" className="surface-card flex flex-wrap items-end gap-3 p-4">
        <div className="space-y-1">
          <Label htmlFor="q">Cari</Label>
          <Input id="q" name="q" defaultValue={first(sp.q) ?? ""} placeholder="Nama atau email" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="role">Peran</Label>
          <Select id="role" name="role" defaultValue={first(sp.role) ?? "all"}>
            <option value="all">Semua</option>
            <option value="member">Anggota</option>
            <option value="admin">Admin</option>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="active">Status</Label>
          <Select id="active" name="active" defaultValue={first(sp.active) ?? "all"}>
            <option value="all">Semua</option>
            <option value="yes">Aktif</option>
            <option value="no">Nonaktif</option>
          </Select>
        </div>
        <button type="submit" className={buttonClassName({ size: "sm" })}>
          Filter
        </button>
        <ExportLinks kind="members" params={{ q: first(sp.q) }} />
      </form>

      <div className="surface-card overflow-x-auto p-4">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="py-2 pr-2 font-medium">Nama</th>
              <th className="py-2 pr-2 font-medium">Peran</th>
              <th className="py-2 pr-2 font-medium">Status</th>
              <th className="py-2 pr-2 font-medium">Percobaan</th>
              <th className="py-2 pr-2 font-medium">Daftar</th>
              <th className="py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row) => (
              <tr key={row.id} className="border-b border-border/70">
                <td className="py-2 pr-2">
                  <div className="font-medium">{row.name}</div>
                  <div className="text-xs text-muted-foreground">{row.email}</div>
                </td>
                <td className="py-2 pr-2">{row.role}</td>
                <td className="py-2 pr-2">{row.active ? "Aktif" : "Nonaktif"}</td>
                <td className="py-2 pr-2">{row.attemptCount}</td>
                <td className="py-2 pr-2">{formatInTimeZone(row.createdAt, tz)}</td>
                <td className="py-2 text-right">
                  <Link href={`/admin/members/${row.id}`} className={buttonClassName({ variant: "ghost", size: "sm" })}>
                    Detail
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          Halaman {page} / {totalPages}
          {page > 1 ? (
            <Link className={buttonClassName({ variant: "outline", size: "sm" })} href={`/admin/members?page=${page - 1}`}>
              Sebelumnya
            </Link>
          ) : null}
          {page < totalPages ? (
            <Link className={buttonClassName({ variant: "outline", size: "sm" })} href={`/admin/members?page=${page + 1}`}>
              Berikutnya
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
