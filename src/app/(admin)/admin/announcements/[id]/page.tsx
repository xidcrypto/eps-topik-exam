import Link from "next/link";
import { notFound } from "next/navigation";
import { AnnouncementForm } from "@/components/admin/announcement-form";
import { Badge } from "@/components/ui/badge";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { getAnnouncement } from "@/server/services/announcements";

export const metadata = pageMetadata({
  title: "Edit pengumuman",
  path: "/admin/announcements",
  index: false,
});

type PageProps = { params: Promise<{ id: string }> };

export default async function EditAnnouncementPage({ params }: PageProps) {
  const { id } = await params;
  const row = await getAnnouncement(id);
  if (!row) notFound();

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <Badge tone="primary">Pengumuman</Badge>
          <h1 className="text-3xl font-bold tracking-tight">Edit pengumuman</h1>
        </div>
        <Link href="/admin/announcements" className={buttonClassName({ variant: "outline" })}>
          Kembali
        </Link>
      </div>
      <div className="surface-card p-5 sm:p-6">
        <AnnouncementForm initialValues={row} />
      </div>
    </section>
  );
}
