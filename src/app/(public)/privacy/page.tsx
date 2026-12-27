import { pageMetadata } from "@/lib/seo";
import { getSettingsGroup } from "@/server/services/settings";

export const metadata = pageMetadata({
  title: "Kebijakan privasi",
  description: "Bagaimana Latihan EPS-TOPIK mengelola data akun, sesi, dan media latihan.",
  path: "/privacy",
});

export default async function PrivacyPage() {
  const [content, visitors] = await Promise.all([
    getSettingsGroup("content"),
    getSettingsGroup("visitors"),
  ]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <article className="surface-card animate-fade-up space-y-5 p-6 leading-relaxed sm:p-8">
        <h1 className="text-3xl font-bold">{content.privacyTitle}</h1>
        <p className="whitespace-pre-wrap">{content.privacyBody}</p>

        <section className="space-y-3 border-t border-border pt-5">
          <h2 className="text-xl font-semibold">Pelacakan kunjungan</h2>
          <p>
            {visitors.trackingEnabled
              ? "Pelacakan halaman saat ini aktif."
              : "Pelacakan halaman saat ini nonaktif."}{" "}
            Jika aktif, kami mencatat path halaman, jenis perangkat/browser, dan perujuk secara agregat untuk
            meningkatkan situs.
          </p>
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
            <li>Alamat IP mentah tidak disimpan. Yang disimpan adalah hash yang berubah setiap hari.</li>
            <li>Permintaan dari bot atau crawler diabaikan.</li>
            <li>
              Data kunjungan mentah dihapus setelah sekitar {visitors.retentionDays} hari. Ringkasan harian
              (jumlah tayangan/pengunjung) dapat disimpan lebih lama.
            </li>
            <li>Tidak ada cookie iklan pihak ketiga untuk analitik ini.</li>
          </ul>
        </section>
      </article>
    </div>
  );
}
