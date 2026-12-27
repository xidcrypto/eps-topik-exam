import { ExportLinks } from "@/components/admin/export-links";
import { FilterBar } from "@/components/admin/data-table";
import { MembersTable } from "@/components/admin/members-table";
import { pageMetadata } from "@/lib/seo";
import { formatInTimeZone } from "@/lib/datetime";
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
  const role = first(sp.role);
  const active = first(sp.active);
  const sort = first(sp.sort);
  const dir = first(sp.dir) === "asc" ? "asc" : "desc";
  const q = first(sp.q) ?? "";
  const [data, general] = await Promise.all([
    listMembers({
      page,
      pageSize: 20,
      q,
      active: active === "yes" || active === "no" || active === "all" ? active : "all",
      role: role === "member" || role === "admin" || role === "all" ? role : "all",
      sort: sort === "name" || sort === "email" || sort === "created" ? sort : undefined,
      dir,
    }),
    getSettingsGroup("general"),
  ]);
  const query = {
    q: q || undefined,
    role: role || undefined,
    active: active || undefined,
    sort: sort || undefined,
    dir: first(sp.dir) || undefined,
  };

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Anggota</h1>
        <p className="text-muted-foreground">{data.total} akun</p>
      </div>

      <FilterBar
        action="/admin/members"
        extras={<ExportLinks kind="members" params={{ q, role, active }} />}
        fields={[
          { kind: "text", name: "q", label: "Cari", placeholder: "Nama atau email", defaultValue: q },
          {
            kind: "select",
            name: "role",
            label: "Peran",
            defaultValue: role ?? "all",
            options: [
              { value: "all", label: "Semua" },
              { value: "member", label: "Anggota" },
              { value: "admin", label: "Admin" },
            ],
          },
          {
            kind: "select",
            name: "active",
            label: "Status",
            defaultValue: active ?? "all",
            options: [
              { value: "all", label: "Semua" },
              { value: "yes", label: "Aktif" },
              { value: "no", label: "Nonaktif" },
            ],
          },
        ]}
      />

      <MembersTable
        rows={data.rows.map((row) => ({
          id: row.id,
          name: row.name,
          email: row.email,
          role: row.role,
          active: row.active,
          attemptCount: row.attemptCount,
          createdLabel: formatInTimeZone(row.createdAt, general.timezone),
        }))}
        page={data.page}
        pageSize={data.pageSize}
        total={data.total}
        query={query}
        sort={sort}
        dir={dir}
      />
    </section>
  );
}
