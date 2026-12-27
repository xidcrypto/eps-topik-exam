import { pageMetadata } from "@/lib/seo";
import { getSettingsGroup } from "@/server/services/settings";

export const metadata = pageMetadata({
  title: "Kebijakan privasi",
  description: "Bagaimana Latihan EPS-TOPIK mengelola data akun, sesi, dan media latihan.",
  path: "/privacy",
});

export default async function PrivacyPage() {
  const content = await getSettingsGroup("content");
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <article className="surface-card animate-fade-up space-y-5 p-6 leading-relaxed sm:p-8">
        <h1 className="text-3xl font-bold">{content.privacyTitle}</h1>
        <p className="whitespace-pre-wrap">{content.privacyBody}</p>
      </article>
    </div>
  );
}
