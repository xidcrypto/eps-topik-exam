import { Suspense } from "react";
import { SettingsForm } from "@/components/admin/settings-form";
import { RouteSkeleton } from "@/components/spa/route-skeleton";
import { Badge } from "@/components/ui/badge";
import { pageMetadata } from "@/lib/seo";
import { requireAdmin } from "@/server/auth/session";
import { ensureSettingsSeeded, getAppSettings } from "@/server/services/settings";

export const metadata = pageMetadata({
  title: "Pengaturan situs",
  description: "Konfigurasi global situs latihan EPS-TOPIK.",
  path: "/admin/settings",
  index: false,
});

export default async function AdminSettingsPage() {
  await requireAdmin();
  await ensureSettingsSeeded();
  const settings = await getAppSettings({ bypassCache: true });

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge tone="primary">Pengaturan</Badge>
        <h1 className="text-3xl font-bold tracking-tight">Pengaturan situs</h1>
        <p className="max-w-2xl text-muted-foreground">
          Perubahan berlaku segera tanpa redeploy. Rahasia tetap di file lingkungan dan tidak ditampilkan di sini.
          Setiap simpan dicatat di log aktivitas.
        </p>
      </div>
      <Suspense fallback={<RouteSkeleton />}>
        <SettingsForm initial={settings} />
      </Suspense>
    </div>
  );
}
