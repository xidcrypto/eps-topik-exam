import Link from "next/link";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { getCurrentUser, homePathForRole } from "@/server/auth/session";
import { listActiveAnnouncements } from "@/server/services/announcements";
import { getAppSettings } from "@/server/services/settings";

export const metadata = pageMetadata({
  title: "Beranda",
  description: "Latihan EPS-TOPIK mandiri untuk calon pekerja Indonesia: membaca, mendengar, dan simulasi CBT.",
  path: "/",
});

const features = [
  {
    title: "Simulasi CBT",
    body: "Timer server-side, navigator soal, dan autosave jawaban agar latihan terasa seperti ujian.",
  },
  {
    title: "Membaca & mendengar",
    body: "Latihan terarah per kategori dengan penjelasan setelah menjawab di mode praktik.",
  },
  {
    title: "Mobile-first",
    body: "Dirancang untuk layar 375px ke atas, target sentuh nyaman, dan mode gelap sistem.",
  },
];

export default async function HomePage() {
  const [user, settings, activeAnnouncements] = await Promise.all([
    getCurrentUser(),
    getAppSettings(),
    listActiveAnnouncements(),
  ]);
  const { appearance, exam, content } = settings;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <section className="grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="animate-fade-up space-y-6">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">{appearance.landingEyebrow}</p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            {appearance.landingTitle}
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground whitespace-pre-wrap">
            {appearance.landingSubtitle}
          </p>
          <div className="flex flex-wrap gap-3">
            {user ? (
              <Link href={homePathForRole(user.role)} className={buttonClassName({ size: "lg" })}>
                Buka dasbor
              </Link>
            ) : (
              <>
                <Link href="/register" className={buttonClassName({ size: "lg" })}>
                  Daftar gratis
                </Link>
                <Link href="/login" className={buttonClassName({ variant: "outline", size: "lg" })}>
                  Masuk
                </Link>
              </>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{settings.general.disclaimer}</p>
        </div>

        {appearance.showExamFormat ? (
          <div className="surface-card animate-fade-up p-6 sm:p-8" style={{ animationDelay: "80ms" }}>
            <h2 className="text-xl font-semibold">Format ujian yang dilatih</h2>
            <dl className="mt-5 space-y-4 text-sm">
              <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
                <dt>Membaca</dt>
                <dd className="font-semibold">
                  {exam.defaultReadingQuestions} soal · {exam.defaultReadingMinutes} menit
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
                <dt>Mendengar</dt>
                <dd className="font-semibold">
                  {exam.defaultListeningQuestions} soal · {exam.defaultListeningMinutes} menit
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt>Nilai</dt>
                <dd className="font-semibold">{exam.pointsPerQuestion} poin / soal</dd>
              </div>
            </dl>
            <p className="mt-5 text-sm text-muted-foreground">
              Durasi dan nilai lulus dapat dikonfigurasi di pengaturan admin dan per paket.
            </p>
          </div>
        ) : null}
      </section>

      {activeAnnouncements.length > 0 || content.announcementsMarkdown ? (
        <section className="mt-10 space-y-4">
          <h2 className="text-xl font-semibold">Pengumuman</h2>
          {activeAnnouncements.map((item) => (
            <article key={item.id} className="surface-card space-y-2 p-6">
              <h3 className="text-lg font-semibold">{item.title}</h3>
              <p className="whitespace-pre-wrap text-sm text-muted-foreground">{item.body}</p>
            </article>
          ))}
          {content.announcementsMarkdown ? (
            <article className="surface-card space-y-2 p-6">
              <p className="whitespace-pre-wrap text-sm text-muted-foreground">{content.announcementsMarkdown}</p>
            </article>
          ) : null}
        </section>
      ) : null}

      {appearance.showFeatures ? (
        <section className="mt-14 grid gap-4 sm:grid-cols-3">
          {features.map((feature, index) => (
            <article
              key={feature.title}
              className="surface-card animate-fade-up p-5"
              style={{ animationDelay: `${120 + index * 40}ms` }}
            >
              <h2 className="text-lg font-semibold">{feature.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.body}</p>
            </article>
          ))}
        </section>
      ) : null}
    </div>
  );
}
