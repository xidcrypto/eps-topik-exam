import Link from "next/link";
import { AnnouncementForm } from "@/components/admin/announcement-form";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Buat pengumuman",
  path: "/admin/announcements/new",
  index: false,
});

export default function NewAnnouncementPage() {
  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <Badge tone="primary">Pengumuman</Badge>
          <h1 className="text-3xl font-bold tracking-tight">Buat pengumuman</h1>
        </div>
        <Link href="/admin/announcements" className={buttonClassName({ variant: "outline" })}>
          Kembali
        </Link>
      </div>
      <div className="surface-card p-5 sm:p-6">
        <AnnouncementForm />
      </div>
    </section>
  );
}
