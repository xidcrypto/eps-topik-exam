import type { Metadata } from "next";
import { env } from "@/lib/env";
import { SETTINGS_DEFAULTS, type AppSettings } from "@/lib/settings/schema";

export function absoluteUrl(path = "/") {
  return new URL(path, env.APP_URL).toString();
}

export function buildRootMetadata(settings?: Pick<AppSettings, "seo" | "general">): Metadata {
  const seo = settings?.seo ?? SETTINGS_DEFAULTS.seo;
  const general = settings?.general ?? SETTINGS_DEFAULTS.general;
  const siteName = general.siteName || seo.title;
  const description = seo.description;
  return {
    metadataBase: new URL(env.APP_URL),
    title: {
      default: seo.title || siteName,
      template: `%s | ${siteName}`,
    },
    description,
    applicationName: siteName,
    keywords: [
      "EPS-TOPIK",
      "latihan EPS-TOPIK",
      "bahasa Korea",
      "calon pekerja Indonesia",
      "CBT Korea",
      "듣기",
      "읽기",
    ],
    authors: [{ name: siteName }],
    creator: siteName,
    robots: seo.indexingEnabled
      ? { index: true, follow: true, googleBot: { index: true, follow: true } }
      : { index: false, follow: false, googleBot: { index: false, follow: false } },
    alternates: {
      canonical: "/",
      languages: { "id-ID": "/" },
    },
    openGraph: {
      type: "website",
      locale: "id_ID",
      url: absoluteUrl("/"),
      siteName,
      title: seo.title || siteName,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title || siteName,
      description,
    },
    category: "education",
  };
}

/** Static fallback used when generateMetadata is not available. */
export const rootMetadata: Metadata = buildRootMetadata();

export function pageMetadata(input: {
  title: string;
  description?: string;
  path?: string;
  index?: boolean;
  siteName?: string;
}): Metadata {
  const siteName = input.siteName ?? SETTINGS_DEFAULTS.general.siteName;
  const description = input.description ?? SETTINGS_DEFAULTS.seo.description;
  const path = input.path ?? "/";
  return {
    title: input.title,
    description,
    alternates: { canonical: path },
    robots: input.index === false ? { index: false, follow: false } : undefined,
    openGraph: {
      title: `${input.title} | ${siteName}`,
      description,
      url: absoluteUrl(path),
      locale: "id_ID",
      siteName,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${input.title} | ${siteName}`,
      description,
    },
  };
}

export function websiteJsonLd(siteName = SETTINGS_DEFAULTS.general.siteName, description = SETTINGS_DEFAULTS.seo.description) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    description,
    url: absoluteUrl("/"),
    inLanguage: "id-ID",
  };
}
