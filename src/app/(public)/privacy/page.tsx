export const metadata = { title: "Kebijakan privasi" };

export default function PrivacyPage() {
  return <article className="max-w-2xl space-y-5 leading-relaxed"><h1 className="text-3xl font-bold">Kebijakan privasi</h1><p>Kami menyimpan nama dan email untuk mengelola akun belajar. Kata sandi disimpan sebagai hash Argon2id, bukan teks asli.</p><h2 className="text-xl font-semibold">Sesi masuk</h2><p>Cookie sesi diperlukan agar Anda tetap masuk selama maksimal tujuh hari. Cookie tidak dapat dibaca oleh JavaScript. Keluar dari akun akan mencabut sesi di server.</p><h2 className="text-xl font-semibold">Perlindungan akun</h2><p>Percobaan masuk dan pendaftaran dibatasi untuk mencegah penyalahgunaan. Penghitung sementara menggunakan identitas email yang di-hash; alamat IP tidak disimpan oleh fitur ini.</p><h2 className="text-xl font-semibold">Analitik pengunjung</h2><p>Pelacakan pengunjung belum diaktifkan. Kebijakan ini akan diperbarui sebelum fitur tersebut digunakan.</p></article>;
}
