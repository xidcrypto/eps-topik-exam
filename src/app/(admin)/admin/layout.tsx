import { AdminShell } from "@/components/admin/admin-shell";
import { pageMetadata } from "@/lib/seo";
import { requireAdmin } from "@/server/auth/session";
import { getAdminNotices } from "@/server/services/admin-chrome";

export const metadata = pageMetadata({
  title: "Administrator",
  description: "Kelola soal, media, dan paket latihan EPS-TOPIK.",
  path: "/admin",
  index: false,
});

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const notices = await getAdminNotices();
  return (
    <AdminShell userName={user.name} userEmail={user.email} notices={notices}>
      {children}
    </AdminShell>
  );
}
