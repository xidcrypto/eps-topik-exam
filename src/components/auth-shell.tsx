import Link from "next/link";
import { BookOpen, Headphones, ShieldCheck, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { DecorBlobs } from "@/components/motion/decor-blobs";
import { Reveal } from "@/components/motion/reveal";

const highlights = [
  {
    icon: BookOpen,
    title: "Membaca (읽기)",
    body: "Latihan pemahaman teks Korea dengan timer dan navigator soal.",
  },
  {
    icon: Headphones,
    title: "Mendengar (듣기)",
    body: "Audio dikendalikan server agar putaran tetap adil.",
  },
  {
    icon: ShieldCheck,
    title: "Aman di server",
    body: "Kunci jawaban tidak dikirim ke browser sebelum sesi selesai.",
  },
];

export function AuthShell({
  title,
  subtitle,
  children,
  media,
  sideNote,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  media?: ReactNode;
  sideNote?: string;
}) {
  return (
    <div className="bg-mesh relative min-h-[calc(100dvh-8rem)] overflow-hidden">
      <DecorBlobs />
      <div className="relative mx-auto grid w-full max-w-6xl lg:min-h-[calc(100dvh-8rem)] lg:grid-cols-2">
        {/* Brand panel — desktop only */}
        <aside className="relative hidden overflow-hidden border-r border-border/60 bg-card/40 p-10 lg:flex lg:flex-col lg:justify-between">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden />
          <div className="relative space-y-8">
            <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
              <Sparkles className="h-4 w-4" aria-hidden />
              Kembali ke beranda
            </Link>
            <div className="space-y-4">
              <h2 className="max-w-md text-3xl font-bold tracking-tight xl:text-4xl">
                Latihan EPS-TOPIK yang terasa seperti ujian sungguhan.
              </h2>
              <p className="max-w-md text-muted-foreground leading-relaxed">
                Satu akun untuk simulasi berwaktu dan mode latihan. Antarmuka Indonesia, konten soal Korea.
              </p>
            </div>
            <ul className="space-y-4">
              {highlights.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.title} className="flex gap-3 rounded-[var(--radius)] border border-border/70 bg-background/70 p-4 shadow-[var(--shadow-xs)]">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <div>
                      <p className="font-semibold">{item.title}</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">{item.body}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          {sideNote ? (
            <p className="relative mt-10 text-xs leading-relaxed text-muted-foreground">{sideNote}</p>
          ) : null}
        </aside>

        {/* Form panel */}
        <div className="flex items-center justify-center px-4 py-10 sm:px-8 sm:py-14">
          <Reveal className="w-full max-w-md">
            <div className="mb-6 lg:hidden">
              <Link href="/" className="text-sm font-semibold text-primary">
                ← Beranda
              </Link>
            </div>
            <section className="surface-glass space-y-6 bg-card/85 p-6 shadow-[var(--shadow-lift)] backdrop-blur-xl sm:p-8">
              <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
                <p className="text-muted-foreground leading-relaxed">{subtitle}</p>
              </div>
              {media}
              {children}
            </section>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
