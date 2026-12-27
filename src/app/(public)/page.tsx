import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  Headphones,
  LayoutDashboard,
  MonitorSmartphone,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { pageMetadata } from "@/lib/seo";
import { getCurrentUser, homePathForRole } from "@/server/auth/session";
import { listActiveAnnouncements } from "@/server/services/announcements";
import { listPackages } from "@/server/services/content";
import { getAppSettings } from "@/server/services/settings";

export const metadata = pageMetadata({
  title: "Beranda",
  description: "Latihan EPS-TOPIK mandiri untuk calon pekerja Indonesia: membaca, mendengar, dan simulasi CBT.",
  path: "/",
});

const features = [
  {
    icon: MonitorSmartphone,
    title: "Simulasi CBT",
    body: "Timer server-side, navigator soal, penanda ragu, dan autosave agar latihan terasa seperti ujian sungguhan.",
  },
  {
    icon: BookOpen,
    title: "Membaca & mendengar",
    body: "Latihan terarah per kategori dengan penjelasan setelah menjawab di mode praktik.",
  },
  {
    icon: Target,
    title: "Analisis kelemahan",
    body: "Lihat kategori terlemah dan tren skor agar Anda tahu apa yang perlu dilatih berikutnya.",
  },
  {
    icon: ShieldCheck,
    title: "Aman & adil",
    body: "Kunci jawaban di server, tidak bocor ke browser sebelum selesai, dan hasil dihitung di pusat.",
  },
  {
    icon: Headphones,
    title: "Audio terkendali",
    body: "Pemutar audio dengan batas putar di server — cocok untuk latihan bagian mendengar.",
  },
  {
    icon: LayoutDashboard,
    title: "Siap mobile",
    body: "Dirancang dari layar 375px, target sentuh nyaman, mode gelap, dan akses keyboard.",
  },
];

const steps = [
  {
    step: "01",
    title: "Buat akun",
    body: "Daftar dengan email jika pendaftaran dibuka, atau masuk jika sudah punya akun.",
  },
  {
    step: "02",
    title: "Pilih paket",
    body: "Mulai simulasi berwaktu atau latihan per kategori sesuai kebutuhan Anda.",
  },
  {
    step: "03",
    title: "Kerjakan seperti CBT",
    body: "Jawab, tandai ragu, navigasi soal, dan kirim saat siap. Timer dikontrol server.",
  },
  {
    step: "04",
    title: "Tinjau hasil",
    body: "Lihat skor per bagian, pembahasan, dan kategori yang perlu ditingkatkan.",
  },
];

function parseFaq(body: string): Array<{ q: string; a: string }> {
  const blocks = body
    .split(/\n(?=Q:)/)
    .map((b) => b.trim())
    .filter(Boolean);
  const items: Array<{ q: string; a: string }> = [];
  for (const block of blocks) {
    const qMatch = block.match(/^Q:\s*(.+?)(?:\n|$)/);
    const aMatch = block.match(/\nA:\s*([\s\S]+)$/);
    if (qMatch && aMatch) {
      items.push({ q: qMatch[1]!.trim(), a: aMatch[1]!.trim() });
    }
  }
  return items;
}

export default async function HomePage() {
  const [user, settings, activeAnnouncements, packages] = await Promise.all([
    getCurrentUser(),
    getAppSettings(),
    listActiveAnnouncements(),
    listPackages({ status: "published" }),
  ]);
  const { appearance, exam, content, general } = settings;
  const faqItems = parseFaq(content.faqBody).slice(0, 6);
  const ctaHref = user ? homePathForRole(user.role) : "/register";
  const ctaLabel = user ? "Buka dasbor" : "Mulai latihan gratis";

  return (
    <div className="bg-mesh">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
          <div className="animate-fade-up space-y-6">
            <p className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/80 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-primary shadow-[var(--shadow-xs)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              {appearance.landingEyebrow}
            </p>
            <h1 className="max-w-3xl text-[length:var(--text-display)] font-bold leading-[var(--leading-tight)] tracking-tight">
              {appearance.landingTitle}
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg whitespace-pre-wrap">
              {appearance.landingSubtitle}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href={ctaHref} className={buttonClassName({ size: "lg" })}>
                {ctaLabel}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              {!user ? (
                <Link href="/login" className={buttonClassName({ variant: "outline", size: "lg" })}>
                  Sudah punya akun? Masuk
                </Link>
              ) : (
                <Link href="/practice" className={buttonClassName({ variant: "outline", size: "lg" })}>
                  Mode latihan
                </Link>
              )}
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden />
                UI Bahasa Indonesia
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden />
                Soal Bahasa Korea
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden />
                Bukan situs resmi HRD Korea
              </li>
            </ul>
          </div>

          {appearance.showExamFormat ? (
            <Card
              className="animate-fade-up border-primary/15 bg-card/95"
              style={{ animationDelay: "80ms" }}
            >
              <CardHeader>
                <div className="mb-1 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Clock3 className="h-5 w-5" aria-hidden />
                </div>
                <CardTitle>Format yang dilatih</CardTitle>
                <CardDescription>
                  Mengikuti struktur umum EPS-TOPIK. Durasi dan nilai lulus dapat diatur admin per paket.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-0">
                <dl className="divide-y divide-border text-sm">
                  <div className="flex items-center justify-between gap-3 py-3.5 first:pt-0">
                    <dt className="inline-flex items-center gap-2 font-medium">
                      <BookOpen className="h-4 w-4 text-primary" aria-hidden />
                      Membaca (읽기)
                    </dt>
                    <dd className="text-right font-semibold tabular-nums">
                      {exam.defaultReadingQuestions} soal
                      <span className="block text-xs font-normal text-muted-foreground">
                        {exam.defaultReadingMinutes} menit
                      </span>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-3.5">
                    <dt className="inline-flex items-center gap-2 font-medium">
                      <Headphones className="h-4 w-4 text-primary" aria-hidden />
                      Mendengar (듣기)
                    </dt>
                    <dd className="text-right font-semibold tabular-nums">
                      {exam.defaultListeningQuestions} soal
                      <span className="block text-xs font-normal text-muted-foreground">
                        {exam.defaultListeningMinutes} menit
                      </span>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-3.5 last:pb-0">
                    <dt className="font-medium">Bobot nilai</dt>
                    <dd className="font-semibold tabular-nums">{exam.pointsPerQuestion} poin / soal</dd>
                  </div>
                </dl>
                {appearance.landingBannerMediaId ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/media/${appearance.landingBannerMediaId}`}
                    alt=""
                    className="mt-5 aspect-[16/9] w-full rounded-xl object-cover"
                  />
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </section>

      {/* Announcements */}
      {activeAnnouncements.length > 0 || content.announcementsMarkdown ? (
        <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Pengumuman</h2>
            {activeAnnouncements.map((item) => (
              <article key={item.id} className="surface-card space-y-2 border-l-4 border-l-primary p-5 sm:p-6">
                <h3 className="text-lg font-semibold">{item.title}</h3>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </article>
            ))}
            {content.announcementsMarkdown ? (
              <article className="surface-card p-5 sm:p-6">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                  {content.announcementsMarkdown}
                </p>
              </article>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Features */}
      {appearance.showFeatures ? (
        <section id="fitur" className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Fitur</p>
            <h2 className="mt-2 text-[length:var(--text-title)] font-bold tracking-tight">
              Dirancang untuk persiapan yang serius
            </h2>
            <p className="mt-3 text-muted-foreground">
              Bukan sekadar kuis. Alur ujian, keamanan jawaban, dan umpan balik dibuat agar Anda siap menghadapi format CBT.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="group surface-card animate-fade-up p-5 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] sm:p-6"
                  style={{ animationDelay: `${80 + index * 40}ms` }}
                >
                  <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary transition group-hover:scale-105">
                    <Icon className="h-5 w-5" aria-hidden />
                  </div>
                  <h3 className="text-lg font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.body}</p>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* How it works */}
      <section id="cara-kerja" className="border-y border-border/70 bg-card/40">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Cara kerja</p>
            <h2 className="mt-2 text-[length:var(--text-title)] font-bold tracking-tight">Empat langkah ke hasil</h2>
            <p className="mt-3 text-muted-foreground">
              Alur sederhana dari daftar hingga tinjauan skor — tanpa gangguan saat sesi ujian berjalan.
            </p>
          </div>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((item) => (
              <li key={item.step} className="relative rounded-[var(--radius)] border border-border bg-background p-5 shadow-[var(--shadow-xs)]">
                <span className="text-xs font-bold tracking-widest text-primary">{item.step}</span>
                <h3 className="mt-2 text-base font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Packages */}
      <section id="paket" className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Paket ujian</p>
            <h2 className="mt-2 text-[length:var(--text-title)] font-bold tracking-tight">Siap dikerjakan</h2>
            <p className="mt-3 text-muted-foreground">
              Paket terbit yang tersedia untuk simulasi. Masuk untuk memulai atau melanjutkan percobaan.
            </p>
          </div>
          {user ? (
            <Link href="/dashboard" className={buttonClassName({ variant: "outline" })}>
              Lihat di dasbor
            </Link>
          ) : null}
        </div>
        {packages.length === 0 ? (
          <div className="mt-8 rounded-[var(--radius)] border border-dashed border-border bg-card/50 px-6 py-12 text-center">
            <p className="font-semibold">Belum ada paket terbit</p>
            <p className="mt-1 text-sm text-muted-foreground">Administrator akan menerbitkan paket latihan segera.</p>
          </div>
        ) : (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {packages.map((pack) => (
              <li key={pack.id}>
                <Card className="h-full transition hover:shadow-[var(--shadow-lift)]">
                  <CardHeader>
                    <CardTitle className="text-xl">{pack.title}</CardTitle>
                    {pack.description ? (
                      <CardDescription className="line-clamp-3 whitespace-pre-wrap">{pack.description}</CardDescription>
                    ) : null}
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-2 text-xs font-medium">
                      <span className="rounded-full bg-primary-soft px-2.5 py-1 text-primary">
                        {Number(pack.questionCount)} soal
                      </span>
                      <span className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">
                        Lulus {pack.config.passingScore}
                      </span>
                      {pack.config.sectionOrder.map((section) => (
                        <span key={section} className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground">
                          {section === "reading" ? "Membaca" : "Mendengar"}{" "}
                          {pack.config.sectionDurationsMinutes[section]} mnt
                        </span>
                      ))}
                    </div>
                    <Link
                      href={user ? "/dashboard" : "/login"}
                      className={buttonClassName({ variant: "soft", className: "w-full sm:w-auto" })}
                    >
                      {user ? "Mulai dari dasbor" : "Masuk untuk mulai"}
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-border/70 bg-card/30">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">FAQ</p>
              <h2 className="mt-2 text-[length:var(--text-title)] font-bold tracking-tight">{content.faqTitle}</h2>
              <p className="mt-3 text-muted-foreground">
                Jawaban singkat seputar platform. Detail lengkap ada di halaman FAQ.
              </p>
              <Link href="/faq" className={buttonClassName({ variant: "outline", className: "mt-6" })}>
                Buka FAQ lengkap
              </Link>
            </div>
            <div className="space-y-3">
              {faqItems.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada FAQ yang dikonfigurasi.</p>
              ) : (
                faqItems.map((item) => (
                  <details
                    key={item.q}
                    className="group rounded-[var(--radius)] border border-border bg-background open:shadow-[var(--shadow-sm)]"
                  >
                    <summary className="cursor-pointer list-none px-5 py-4 font-semibold marker:content-none [&::-webkit-details-marker]:hidden">
                      <span className="flex items-center justify-between gap-3">
                        {item.q}
                        <span className="text-muted-foreground transition group-open:rotate-45" aria-hidden>
                          +
                        </span>
                      </span>
                    </summary>
                    <p className="border-t border-border px-5 py-4 text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">
                      {item.a}
                    </p>
                  </details>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-primary/20 bg-primary px-6 py-10 text-primary-foreground shadow-[var(--shadow-lift)] sm:px-10 sm:py-12">
          <div
            className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl"
            aria-hidden
          />
          <div className="relative max-w-2xl space-y-4">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Siap mengasah kemampuan Korea Anda?</h2>
            <p className="text-primary-foreground/90">
              Latihan mandiri, hasil terukur, dan antarmuka yang nyaman di ponsel. {general.disclaimer}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href={ctaHref}
                className={buttonClassName({
                  size: "lg",
                  className: "bg-card text-card-foreground hover:bg-card/90",
                })}
              >
                {ctaLabel}
              </Link>
              <Link
                href="/faq"
                className={buttonClassName({
                  variant: "outline",
                  size: "lg",
                  className: "border-primary-foreground/40 text-primary-foreground hover:bg-white/10",
                })}
              >
                Pelajari dulu
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
