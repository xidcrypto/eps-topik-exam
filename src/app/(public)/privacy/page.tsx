import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Kebijakan privasi",
  description: "Bagaimana Latihan EPS-TOPIK mengelola data akun, sesi, dan media latihan.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <article className="surface-card animate-fade-up space-y-5 p-6 leading-relaxed sm:p-8">
        <h1 className="text-3xl font-bold">Kebijakan privasi</h1>
        <p>
          Kami menyimpan nama dan email untuk mengelola akun belajar. Kata sandi disimpan sebagai hash Argon2id, bukan teks asli.
        </p>
        <h2 className="text-xl font-semibold">Sesi masuk</h2>
        <p>
          Cookie sesi diperlukan agar Anda tetap masuk selama maksimal tujuh hari. Cookie bersifat httpOnly dan tidak dapat dibaca oleh JavaScript.
          Keluar dari akun akan mencabut sesi di server.
        </p>
        <h2 className="text-xl font-semibold">Perlindungan akun</h2>
        <p>
          Percobaan masuk dan pendaftaran dibatasi untuk mencegah penyalahgunaan. Penghitung sementara menggunakan identitas email yang di-hash;
          alamat IP tidak disimpan oleh fitur ini.
        </p>
        <h2 className="text-xl font-semibold">Media latihan</h2>
        <p>
          Gambar dan audio soal disimpan di luar folder publik dan hanya dilayani kepada pengguna yang sudah masuk melalui endpoint media terproteksi.
        </p>
        <h2 className="text-xl font-semibold">Analitik pengunjung</h2>
        <p>
          Pelacakan pengunjung belum diaktifkan. Kebijakan ini akan diperbarui sebelum fitur tersebut digunakan, termasuk penjelasan hash harian dan retensi data.
        </p>
        <p className="text-sm text-muted-foreground">
          Platform ini adalah situs latihan mandiri dan bukan situs resmi HRD Korea.
        </p>
      </article>
    </div>
  );
}
