import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Clock3,
  Headphones,
  LayoutDashboard,
  MonitorSmartphone,
  ShieldCheck,
  Target,
} from "lucide-react";
import { AccordionList } from "@/components/motion/accordion";
import { buttonClassName } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import { getCurrentUser, homePathForRole } from "@/server/auth/session";
import { listActiveAnnouncements } from "@/server/services/announcements";
import { getAdminContentStats, listPackages } from "@/server/services/content";
import { getHomeProgress } from "@/server/services/exam";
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
    body: "Timer di server, navigator soal, dan simpanan otomatis.",
  },
  {
    icon: BookOpen,
    title: "Membaca & mendengar",
    body: "Latihan per kategori. Pembahasan muncul setelah jawaban dikunci.",
  },
  {
    icon: Target,
    title: "Analisis kelemahan",
    body: "Skor per bagian dan kategori terlemah dari sesi Anda sendiri.",
  },
  {
    icon: ShieldCheck,
    title: "Kunci di server",
    body: "Jawaban benar tidak dikirim ke browser sebelum sesi selesai.",
  },
  {
    icon: Headphones,
    title: "Audio terkendali",
    body: "Pemutar mendengar dengan sisa putar yang dihitung di server.",
  },
  {
    icon: LayoutDashboard,
    title: "Nyaman di ponsel",
    body: "Dirancang dari layar 375 px, target sentuh 44 px.",
  },
];

const steps = [
  { step: "01", title: "Buat akun", body: "Daftar jika pendaftaran dibuka, atau masuk dengan akun yang ada." },
  { step: "02", title: "Kerjakan paket", body: "Pilih simulasi berwaktu atau latihan per kategori." },
  { step: "03", title: "Tinjau hasil", body: "Lihat skor, soal yang salah, dan kategori yang perlu diulang." },
];

const previewOptions = ["마십니다", "읽습니다", "탑니다", "신습니다"];

function parseFaq(body: string): Array<{ q: string; a: string }> {
  const blocks = body
    .split(/\n(?=Q:)/)
    .map((block) => block.trim())
    .filter(Boolean);
  const items: Array<{ q: string; a: string }> = [];
  for (const block of blocks) {
    const qMatch = block.match(/^Q:\s*(.+?)(?:\n|$)/);
    const aMatch = block.match(/\nA:\s*([\s\S]+)$/);
    if (qMatch && aMatch) items.push({ q: qMatch[1]!.trim(), a: aMatch[1]!.trim() });
  }
  return items;
}

function ExamPreview() {
  return (
    <div className="rounded-2xl border border-border bg-card p-3 shadow-[var(--shadow-sm)]" aria-hidden>
      <div className="flex h-10 items-center justify-between gap-2 border-b border-border px-1 text-xs font-semibold">
        <span className="tabular-nums">3/20</span>
        <span className="font-mono tabular-nums text-primary">18:42</span>
      </div>
      <div className="mt-2 rounded-xl bg-primary-soft px-3 py-2 text-sm leading-snug text-foreground" lang="ko">
        저는 아침에 커피를 ( &nbsp; ).
      </div>
      <p className="mt-2 text-[15px] font-medium leading-snug" lang="ko">
        빈칸에 알맞은 것을 고르십시오.
      </p>
      <ul className="mt-2 space-y-1.5">
        {previewOptions.map((text, index) => (
          <li
            key={text}
            className={
              index === 0
                ? "flex min-h-12 items-center gap-2 rounded-xl border-2 border-primary bg-primary-soft px-3 text-sm font-medium"
                : "flex min-h-12 items-center gap-2 rounded-xl border border-border bg-background px-3 text-sm"
            }
            lang="ko"
          >
            <span className="w-5 shrink-0 text-center">{["①", "②", "③", "④"][index]}</span>
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function HomePage() {
  const user = await getCurrentUser();
  const [settings, activeAnnouncements, packages, stats, progress] = await Promise.all([
    getAppSettings(),
    listActiveAnnouncements(),
    listPackages({ status: "published" }),
    getAdminContentStats(),
    user ? getHomeProgress(user.id) : Promise.resolve(null),
  ]);
  const { appearance, exam, content, general } = settings;
  const faqItems = parseFaq(content.faqBody).slice(0, 6);
  const guest = !user;
  const ctaHref = guest ? "/register" : (progress?.href ?? homePathForRole(user.role));
  const ctaLabel = guest ? "Mulai latihan gratis" : "Lanjutkan belajar";
  const secondaryHref = guest ? "/login" : "/practice";
  const secondaryLabel = guest ? "Sudah punya akun? Masuk" : "Mode latihan";

  return (
    <div className="bg-background">
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-6 top-0 h-28 w-28 rounded-bl-[40px] bg-primary/10" aria-hidden />
        <div className="relative mx-auto grid w-full max-w-6xl gap-6 px-4 pb-8 pt-4 sm:px-6 sm:pt-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-10 lg:py-12">
          <div className="min-w-0 space-y-3">
            <p className="truncate text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              {appearance.landingEyebrow}
            </p>
            <h1 className="line-clamp-3 text-[34px] font-bold leading-[1.15] tracking-tight sm:text-[40px]">
              {appearance.landingTitle}
            </h1>
            <p className="line-clamp-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
              {appearance.landingSubtitle}
            </p>
            <div className="flex flex-col gap-2 pt-1 sm:max-w-sm">
              <Link href={ctaHref} prefetch className={buttonClassName({ size: "lg", className: "w-full" })}>
                {ctaLabel}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href={secondaryHref} prefetch className={buttonClassName({ variant: "outline", size: "lg", className: "w-full" })}>
                {secondaryLabel}
              </Link>
            </div>
            {!guest ? (
              <p className="text-sm text-muted-foreground">
                {progress ? (
                  <>
                    <span className="font-medium text-foreground">{progress.detail}</span>
                    {" · "}
                    {progress.title}
                  </>
                ) : (
                  "Belum ada sesi. Mulai dari paket atau mode latihan."
                )}
              </p>
            ) : null}
          </div>
          <ExamPreview />
        </div>
      </section>

      {activeAnnouncements.length > 0 || content.announcementsMarkdown ? (
        <section className="mx-auto w-full max-w-6xl space-y-2 px-4 pb-2 sm:px-6">
          {activeAnnouncements.map((item) => (
            <article key={item.id} className="rounded-2xl border border-border border-l-4 border-l-primary bg-card p-4">
              <h2 className="text-base font-semibold">{item.title}</h2>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{item.body}</p>
            </article>
          ))}
          {content.announcementsMarkdown ? (
            <article className="rounded-2xl border border-border bg-card p-4">
              <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{content.announcementsMarkdown}</p>
            </article>
          ) : null}
        </section>
      ) : null}

      <section aria-label="Fakta dari basis data" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Yang tersedia</h2>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { label: "Soal terbit", value: String(stats.publishedQuestions) },
            { label: "Paket terbit", value: String(stats.publishedPackages) },
            { label: "Membaca", value: `${exam.defaultReadingQuestions} soal` },
            { label: "Mendengar", value: `${exam.defaultListeningQuestions} soal` },
          ].map((fact) => (
            <li key={fact.label} className="rounded-2xl border border-border bg-card p-3">
              <p className="text-lg font-bold tabular-nums tracking-tight">{fact.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{fact.label}</p>
            </li>
          ))}
        </ul>
      </section>

      {appearance.showFeatures ? (
        <section id="fitur" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight">Fitur latihan</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Alur ujian, kunci jawaban, dan umpan balik dibuat agar latihan mendekati format CBT.
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.title} className="rounded-2xl border border-border bg-card p-4">
                  <Icon className="h-5 w-5 text-primary" aria-hidden />
                  <h3 className="mt-2 text-base font-semibold">{feature.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{feature.body}</p>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section id="cara-kerja" className="border-y border-border bg-card">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight">Tiga langkah</h2>
          <ol className="mt-4 grid gap-2 lg:grid-cols-3">
            {steps.map((item) => (
              <li key={item.step} className="rounded-2xl border border-border bg-background p-4">
                <span className="text-xs font-bold tracking-widest text-primary">{item.step}</span>
                <h3 className="mt-1 text-base font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {appearance.showExamFormat ? (
        <section id="format" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight">Format latihan</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Mengikuti struktur umum EPS-TOPIK. Durasi dan nilai lulus diatur admin, lalu dibekukan saat sesi dimulai.
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            <li className="rounded-2xl border border-border bg-card p-4">
              <p className="inline-flex items-center gap-2 text-base font-semibold">
                <BookOpen className="h-4 w-4 text-primary" aria-hidden />
                Membaca <span lang="ko">읽기</span>
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {exam.defaultReadingQuestions} soal · {exam.defaultReadingMinutes} menit
              </p>
            </li>
            <li className="rounded-2xl border border-border bg-card p-4">
              <p className="inline-flex items-center gap-2 text-base font-semibold">
                <Headphones className="h-4 w-4 text-primary" aria-hidden />
                Mendengar <span lang="ko">듣기</span>
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                {exam.defaultListeningQuestions} soal · {exam.defaultListeningMinutes} menit
              </p>
            </li>
          </ul>
          <p className="mt-2 inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Clock3 className="h-4 w-4" aria-hidden />
            {exam.pointsPerQuestion} poin per soal
          </p>
        </section>
      ) : null}

      <section id="paket" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Paket ujian</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Paket yang sudah diterbitkan admin.</p>
          </div>
        </div>
        {packages.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-card px-4 py-8 text-center">
            <p className="font-semibold">Belum ada paket terbit</p>
            <p className="mt-1 text-sm text-muted-foreground">Paket akan muncul di sini setelah admin menerbitkannya.</p>
          </div>
        ) : (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {packages.map((pack) => (
              <li key={pack.id} className="rounded-2xl border border-border bg-card p-4">
                <h3 className="text-lg font-semibold">{pack.title}</h3>
                {pack.description ? (
                  <p className="mt-1 line-clamp-3 text-sm leading-6 text-muted-foreground">{pack.description}</p>
                ) : null}
                <p className="mt-3 text-xs font-medium text-muted-foreground">
                  {Number(pack.questionCount)} soal · lulus {pack.config.passingScore}
                </p>
                <Link
                  href={user ? "/dashboard" : "/login"}
                  className={buttonClassName({ variant: "soft", className: "mt-3 w-full sm:w-auto" })}
                >
                  {user ? "Mulai dari dasbor" : "Masuk untuk mulai"}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="faq" className="border-t border-border bg-card">
        <div className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-8 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{content.faqTitle}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Jawaban singkat. Detail ada di halaman FAQ.</p>
            <Link href="/faq" className={buttonClassName({ variant: "outline", className: "mt-4" })}>
              Buka FAQ lengkap
            </Link>
          </div>
          <div>
            {faqItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada FAQ yang dikonfigurasi.</p>
            ) : (
              <AccordionList items={faqItems} />
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <div className="rounded-2xl bg-primary px-4 py-6 text-primary-foreground sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight">Siap mengasah kemampuan Korea Anda?</h2>
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-primary-foreground/90">{general.disclaimer}</p>
          <div className="mt-4 flex flex-col gap-2 sm:max-w-sm">
            <Link href={ctaHref} className={buttonClassName({ size: "lg", className: "w-full bg-card text-card-foreground hover:bg-card/90" })}>
              {ctaLabel}
            </Link>
            <Link
              href="/faq"
              className={buttonClassName({
                variant: "outline",
                size: "lg",
                className: "w-full border-primary-foreground/40 text-primary-foreground hover:bg-white/10",
              })}
            >
              Pelajari dulu
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
