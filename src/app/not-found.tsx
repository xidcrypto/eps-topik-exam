import Link from "next/link";
import { buttonClassName } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <section className="surface-card animate-fade-up space-y-5 p-8">
        <h1 className="text-3xl font-bold">Halaman tidak ditemukan</h1>
        <p className="text-muted-foreground">Periksa kembali alamat halaman yang Anda cari.</p>
        <Link href="/" className={buttonClassName()}>Kembali ke beranda</Link>
      </section>
    </div>
  );
}
