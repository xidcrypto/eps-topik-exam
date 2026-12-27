import { pageMetadata } from "@/lib/seo";
import { getSettingsGroup } from "@/server/services/settings";

export const metadata = pageMetadata({
  title: "Syarat penggunaan",
  description: "Syarat penggunaan platform latihan EPS-TOPIK.",
  path: "/terms",
});

export default async function TermsPage() {
  const content = await getSettingsGroup("content");
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <article className="surface-card animate-fade-up space-y-5 p-6 leading-relaxed sm:p-8">
        <h1 className="text-3xl font-bold">{content.termsTitle}</h1>
        <p className="whitespace-pre-wrap">{content.termsBody}</p>
      </article>
    </div>
  );
}
