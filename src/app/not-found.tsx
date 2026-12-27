import Link from "next/link";

export default function NotFound() {
  return <section className="space-y-5"><h1 className="text-3xl font-bold">Halaman tidak ditemukan</h1><p>Periksa kembali alamat halaman yang Anda cari.</p><Link className="inline-flex min-h-11 items-center text-primary underline" href="/">Kembali ke beranda</Link></section>;
}
