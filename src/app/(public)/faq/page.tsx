import { pageMetadata } from "@/lib/seo";
import { getSettingsGroup } from "@/server/services/settings";

export const metadata = pageMetadata({
  title: "Pertanyaan umum",
  description: "FAQ latihan EPS-TOPIK.",
  path: "/faq",
});

export default async function FaqPage() {
  const content = await getSettingsGroup("content");
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <article className="surface-card animate-fade-up space-y-5 p-6 leading-relaxed sm:p-8">
        <h1 className="text-3xl font-bold">{content.faqTitle}</h1>
        <p className="whitespace-pre-wrap">{content.faqBody}</p>
      </article>
    </div>
  );
}
