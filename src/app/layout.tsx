import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Noto_Sans_KR } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { MaintenanceGate } from "@/components/maintenance-gate";
import { PageViewTracker } from "@/components/page-view-tracker";
import { buildRootMetadata, websiteJsonLd } from "@/lib/seo";
import { getCurrentUser } from "@/server/auth/session";
import { getAppSettings } from "@/server/services/settings";
import "./globals.css";

const notoSans = Noto_Sans_KR({
  subsets: ["latin"],
  variable: "--font-noto-sans-kr",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getAppSettings();
  const meta = buildRootMetadata(settings);
  if (settings.general.faviconMediaId) {
    meta.icons = { icon: `/api/media/${settings.general.faviconMediaId}` };
  }
  return meta;
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
  ],
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [user, settings] = await Promise.all([getCurrentUser(), getAppSettings()]);
  const primary = settings.appearance.primaryColor;

  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      className={notoSans.variable}
      data-theme={settings.appearance.defaultTheme === "system" ? undefined : settings.appearance.defaultTheme}
      style={
        {
          ["--primary" as string]: primary,
          ["--primary-foreground" as string]: "#ffffff",
        } as React.CSSProperties
      }
    >
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteJsonLd(settings.general.siteName, settings.seo.description)),
          }}
        />
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-3"
        >
          Lewati ke konten utama
        </a>
        <SiteHeader user={user} siteName={settings.general.siteName} logoMediaId={settings.general.logoMediaId} />
        <main id="konten" className="w-full flex-1">
          <MaintenanceGate
            enabled={settings.maintenance.enabled}
            message={settings.maintenance.message}
            isAdmin={user?.role === "admin"}
          >
            {children}
          </MaintenanceGate>
        </main>
        <SiteFooter
          footerText={settings.general.footerText}
          disclaimer={settings.general.disclaimer}
          contactEmail={settings.general.contactEmail}
          contactPhone={settings.general.contactPhone}
        />
        <Suspense fallback={null}>
          <PageViewTracker enabled={settings.visitors.trackingEnabled} />
        </Suspense>
      </body>
    </html>
  );
}
