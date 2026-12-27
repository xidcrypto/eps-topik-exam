import Link from "next/link";
import { notFound } from "next/navigation";
import { MemberActions } from "@/components/admin/member-actions";
import { Sparkline } from "@/components/admin/sparkline";
import { Badge } from "@/components/ui/badge";
import { formatIdNumber } from "@/lib/format-id";
import { buttonClassName } from "@/components/ui/button";
import { formatInTimeZone } from "@/lib/datetime";
import { pageMetadata } from "@/lib/seo";
import { requireAdmin } from "@/server/auth/session";
import { getMemberDetail } from "@/server/services/admin-reports";
import { getSettingsGroup } from "@/server/services/settings";

export const metadata = pageMetadata({
  title: "Detail anggota",
  path: "/admin/members",
  index: false,
});

type PageProps = { params: Promise<{ id: string }> };

export default async function AdminMemberDetailPage({ params }: PageProps) {
  const admin = await requireAdmin();
  const { id } = await params;
  const [detail, general] = await Promise.all([getMemberDetail(id), getSettingsGroup("general")]);
  if (!detail) notFound();
  const tz = general.timezone;
  const finished = detail.attempts.filter((attempt) => attempt.total != null);
  const average = finished.length
    ? finished.reduce((sum, attempt) => sum + (attempt.total ?? 0), 0) / finished.length
    : null;
  const passedCount = finished.filter((attempt) => attempt.passed).length;
  const spark = finished.slice(0, 12).reverse().map((attempt) => attempt.total ?? 0);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <Badge tone="primary">{detail.user.role === "admin" ? "Admin" : "Anggota"}</Badge>
          <h1 className="text-3xl font-bold tracking-tight">{detail.user.name}</h1>
          <p className="text-muted-foreground">
            {detail.user.email} · {detail.user.role} · {detail.user.active ? "Aktif" : "Nonaktif"}
          </p>
          <p className="text-sm text-muted-foreground">
            Bergabung {formatInTimeZone(detail.user.createdAt, tz)}
          </p>
        </div>
        <Link href="/admin/members" className={buttonClassName({ variant: "outline" })}>
          Kembali
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="surface-card p-5">
          <h2 className="text-lg font-semibold">Tindakan berisiko</h2>
          <p className="mt-1 text-sm text-muted-foreground">Semua tindakan dicatat di log audit.</p>
          <div className="mt-4">
            <MemberActions
              userId={detail.user.id}
              active={detail.user.active}
              isSelf={detail.user.id === admin.id}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="surface-card p-5">
            <h2 className="text-lg font-semibold">Sesi</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {detail.sessions.length === 0 ? (
                <li className="text-muted-foreground">Tidak ada sesi tersimpan.</li>
              ) : (
                detail.sessions.map((s) => (
                  <li key={s.tokenHashPrefix} className="flex justify-between gap-2 border-b border-border/60 pb-2">
                    <span>
                      {s.tokenHashPrefix}… · {s.active ? "Aktif" : "Kedaluwarsa"}
                    </span>
                    <span className="text-muted-foreground">{formatInTimeZone(s.expiresAt, tz)}</span>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="surface-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Riwayat skor</h2>
                <p className="text-sm text-muted-foreground">
                  {finished.length} percobaan selesai
                  {detail.attempts.length === 50 ? " · 50 terbaru" : ""}
                </p>
              </div>
              {spark.length > 1 ? <Sparkline values={spark} label="Tren skor terbaru" /> : null}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-sm text-muted-foreground">Rata-rata</p>
                <p className="text-2xl font-bold tabular-nums">{average == null ? "—" : formatIdNumber(average, 1)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Lulus latihan</p>
                <p className="text-2xl font-bold tabular-nums">
                  {finished.length ? `${passedCount}/${finished.length}` : "—"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Skor terakhir</p>
                <p className="text-2xl font-bold tabular-nums">
                  {finished[0]?.total == null ? "—" : formatIdNumber(finished[0].total, 1)}
                </p>
              </div>
            </div>
          </div>

          <div className="surface-card overflow-x-auto p-5">
            <h2 className="text-lg font-semibold">Riwayat percobaan</h2>
            <table className="mt-3 w-full min-w-[28rem] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 pr-2 font-medium">Paket</th>
                  <th className="py-2 pr-2 font-medium">Skor</th>
                  <th className="py-2 font-medium">Mulai</th>
                </tr>
              </thead>
              <tbody>
                {detail.attempts.map((a) => (
                  <tr key={a.id} className="border-b border-border/70">
                    <td className="py-2 pr-2">
                      <Link href={`/admin/results/${a.id}`} className="font-medium underline-offset-2 hover:underline">
                        {a.packageTitle}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {a.mode} · {a.status}
                      </div>
                    </td>
                    <td className="py-2 pr-2">
                      {a.total ?? "—"}
                      {a.passed == null ? "" : a.passed ? " · Lulus" : " · Gagal"}
                    </td>
                    <td className="py-2">{formatInTimeZone(a.startedAt, tz)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
