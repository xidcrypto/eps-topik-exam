import { AdminShell } from "@/components/admin/admin-shell";
import { pageMetadata } from "@/lib/seo";
import { requireAdmin } from "@/server/auth/session";

export const metadata = pageMetadata({
  title: "Administrator",
  description: "Kelola soal, media, dan paket latihan EPS-TOPIK.",
  path: "/admin",
  index: false,
});

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return <AdminShell userName={user.name}>{children}</AdminShell>;
}
