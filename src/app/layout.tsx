import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import Script from "next/script";
import { Noto_Sans_KR, Plus_Jakarta_Sans } from "next/font/google";
import { AppChrome } from "@/components/app-chrome";
import { NavigationProgress } from "@/components/spa/navigation-progress";
import { WarmRoutes } from "@/components/spa/warm-routes";
import { ScrollRestorer } from "@/components/spa/scroll-restore";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { MaintenanceGate } from "@/components/maintenance-gate";
import { PageViewTracker } from "@/components/page-view-tracker";
import { ToastProvider } from "@/components/ui/toast";
import { contrastingForeground } from "@/lib/color";
import { themeColors, themeInitScript } from "@/lib/theme";
import { viewTransitionGuardScript } from "@/lib/view-transition-guard";
import { buildRootMetadata, websiteJsonLd } from "@/lib/seo";
import { getCurrentUser } from "@/server/auth/session";
import { getAppSettings } from "@/server/services/settings";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const notoSans = Noto_Sans_KR({
  subsets: ["latin"],
  variable: "--font-noto-sans-kr",
  display: "swap",
  weight: ["400", "500", "700"],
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
  viewportFit: "cover",
  themeColor: themeColors.light,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [user, settings] = await Promise.all([getCurrentUser(), getAppSettings()]);
  const primary = settings.appearance.primaryColor;
  const primaryFg = contrastingForeground(primary);

  return (
    <html
      lang="id"
      data-scroll-behavior="auto"
      className={`${plusJakarta.variable} ${notoSans.variable}`}
      data-theme={settings.appearance.defaultTheme}
      style={
        {
          ["--primary" as string]: primary,
          ["--primary-foreground" as string]: primaryFg,
          ["--ring" as string]: primary,
          colorScheme: settings.appearance.defaultTheme,
        } as React.CSSProperties
      }
    >
      <body className="flex min-h-dvh flex-col font-sans antialiased">
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript(settings.appearance.defaultTheme)}
        </Script>
        <Script id="view-transition-guard" strategy="beforeInteractive">
          {viewTransitionGuardScript()}
        </Script>
        <ToastProvider>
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
          <AppChrome
            header={
              <SiteHeader user={user} siteName={settings.general.siteName} logoMediaId={settings.general.logoMediaId} />
            }
            footer={
              <SiteFooter
                footerText={settings.general.footerText}
                disclaimer={settings.general.disclaimer}
                contactEmail={settings.general.contactEmail}
                contactPhone={settings.general.contactPhone}
              />
            }
          >
            <MaintenanceGate
              enabled={settings.maintenance.enabled}
              message={settings.maintenance.message}
              isAdmin={user?.role === "admin"}
            >
              {children}
            </MaintenanceGate>
          </AppChrome>
          <Suspense fallback={null}>
            <WarmRoutes
              hrefs={
                user?.role === "admin"
                  ? ["/admin", "/admin/questions", "/admin/results"]
                  : user
                    ? ["/dashboard", "/practice", "/history"]
                    : ["/login", "/register", "/faq"]
              }
            />
            <NavigationProgress />
            <ScrollRestorer />
            <PageViewTracker enabled={settings.visitors.trackingEnabled} />
          </Suspense>
        </ToastProvider>
      </body>
    </html>
  );
}
