import type { Metadata } from "next";
import { Noto_Sans_KR } from "next/font/google";
import Link from "next/link";
import { getCurrentUser } from "@/server/auth/session";
import { logoutAction } from "@/server/actions/auth";
import "./globals.css";

const notoSans = Noto_Sans_KR({ subsets: ["latin"], variable: "--font-noto-sans-kr", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Latihan EPS-TOPIK", template: "%s | Latihan EPS-TOPIK" },
  description: "Persiapan bahasa Korea untuk calon pekerja Indonesia. Platform latihan mandiri EPS-TOPIK.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  return (
    <html lang="id" className={notoSans.variable}>
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <a href="#konten" className="sr-only focus:not-sr-only focus:p-4">Lewati ke konten utama</a>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
          <Link href="/" className="inline-flex min-h-11 items-center font-semibold">Latihan EPS-TOPIK</Link>
          <nav aria-label="Navigasi utama" className="flex flex-wrap items-center gap-4 text-sm">
            {user ? <><Link className="inline-flex min-h-11 items-center" href={user.role === "admin" ? "/admin" : "/dashboard"}>Dasbor</Link><form action={logoutAction}><button className="min-h-11 rounded-lg border border-border px-4">Keluar</button></form></> : <Link className="inline-flex min-h-11 items-center text-primary" href="/login">Masuk</Link>}
          </nav>
        </header>
        <main id="konten" className="mx-auto w-full max-w-4xl flex-1 px-6 py-12">{children}</main>
        <footer className="border-t border-border px-6 py-6 text-sm text-muted-foreground">
          Platform latihan mandiri. Bukan situs resmi HRD Korea. Seleksi kerja yang sebenarnya juga bergantung pada peringkat dan kuota.
          <Link href="/privacy" className="mt-2 flex min-h-11 items-center underline">Kebijakan privasi</Link>
        </footer>
      </body>
    </html>
  );
}
