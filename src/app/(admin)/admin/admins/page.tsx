import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { formatInTimeZone } from "@/lib/datetime";
import { requireAdmin } from "@/server/auth/session";
import { listMembers } from "@/server/services/admin-reports";
import { getSettingsGroup } from "@/server/services/settings";

export const metadata = pageMetadata({
  title: "Admin",
  path: "/admin/admins",
  index: false,
});

export default async function AdminsPage() {
  const actor = await requireAdmin();
  const [data, general] = await Promise.all([
    listMembers({ page: 1, pageSize: 100, role: "admin", active: "all" }),
    getSettingsGroup("general"),
  ]);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Admin</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Akun administrator. Admin baru dibuat lewat skrip atau admin lain. Admin terakhir yang aktif tidak dapat dinonaktifkan.
        </p>
      </div>
      {data.rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-sm text-muted-foreground">
          Belum ada admin.
        </p>
      ) : (
        <ul className="grid gap-3">
          {data.rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)]">
              <div className="min-w-0">
                <p className="font-semibold">{row.name}{row.id === actor.id ? " (Anda)" : ""}</p>
                <p className="truncate text-sm text-muted-foreground">{row.email}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Bergabung {formatInTimeZone(row.createdAt, general.timezone)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={row.active ? "success" : "warning"}>{row.active ? "Aktif" : "Nonaktif"}</Badge>
                <Link href={`/admin/members/${row.id}`} className={buttonClassName({ variant: "outline", size: "sm" })}>
                  Detail
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
