import type { Metadata } from "next";
import { env } from "@/lib/env";

const siteName = "Latihan EPS-TOPIK";
const defaultDescription =
  "Platform latihan mandiri EPS-TOPIK untuk calon pekerja Indonesia. Latih membaca dan mendengarkan bahasa Korea sebelum ujian resmi.";

export function absoluteUrl(path = "/") {
  return new URL(path, env.APP_URL).toString();
}

export const rootMetadata: Metadata = {
  metadataBase: new URL(env.APP_URL),
  title: {
    default: siteName,
    template: `%s | ${siteName}`,
  },
  description: defaultDescription,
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
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  alternates: {
    canonical: "/",
    languages: { "id-ID": "/" },
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: absoluteUrl("/"),
    siteName,
    title: siteName,
    description: defaultDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: siteName,
    description: defaultDescription,
  },
  category: "education",
};

export function pageMetadata(input: {
  title: string;
  description?: string;
  path?: string;
  index?: boolean;
}): Metadata {
  const description = input.description ?? defaultDescription;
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

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    url: absoluteUrl("/"),
    description: defaultDescription,
    inLanguage: "id-ID",
    potentialAction: {
      "@type": "SearchAction",
      target: absoluteUrl("/login"),
      "query-input": "required name=search_term_string",
    },
  };
}
