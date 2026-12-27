import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { getSettingsGroup } from "@/server/services/settings";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = env.APP_URL.replace(/\/$/, "");
  const seo = await getSettingsGroup("seo");

  if (!seo.indexingEnabled) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
      sitemap: `${base}/sitemap.xml`,
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/privacy", "/terms", "/faq"],
        disallow: ["/admin", "/dashboard", "/practice", "/history", "/exam", "/results", "/api/", "/login", "/register"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
