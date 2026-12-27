import type { Metadata } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";

const notoSans = Noto_Sans_KR({ subsets: ["latin"], variable: "--font-noto-sans-kr", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Latihan EPS-TOPIK", template: "%s | Latihan EPS-TOPIK" },
  description: "Persiapan bahasa Korea untuk calon pekerja Indonesia. Platform latihan mandiri EPS-TOPIK.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={notoSans.variable}>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <a href="#konten" className="sr-only focus:not-sr-only focus:p-4">Lewati ke konten utama</a>
        <header className="border-b border-border px-6 py-5 font-semibold">Latihan EPS-TOPIK</header>
        <main id="konten" className="mx-auto w-full max-w-4xl flex-1 px-6 py-12">{children}</main>
        <footer className="border-t border-border px-6 py-6 text-sm text-muted-foreground">
          Platform latihan mandiri. Bukan situs resmi HRD Korea. Seleksi kerja yang sebenarnya juga bergantung pada peringkat dan kuota.
        </footer>
      </body>
    </html>
  );
}
