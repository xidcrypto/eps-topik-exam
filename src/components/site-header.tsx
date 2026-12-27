import Link from "next/link";
import { SiteMenu } from "@/components/site-menu";
import type { SessionUser } from "@/server/auth/service";

/** Keep the brand on one line. Long admin names fall back to the EPS-TOPIK token. */
export function shortSiteName(name: string) {
  const trimmed = name.trim() || "EPS-TOPIK";
  if (trimmed.length <= 18) return trimmed;
  const token = trimmed.match(/EPS-TOPIK/i);
  if (token) return token[0]!;
  return `${trimmed.slice(0, 16).trimEnd()}…`;
}

export function SiteHeader({
  user,
  siteName = "Latihan EPS-TOPIK",
  logoMediaId = null,
}: {
  user: SessionUser | null;
  siteName?: string;
  logoMediaId?: string | null;
}) {
  const label = shortSiteName(siteName);

  return (
    <header
      className="sticky top-0 z-40 border-b border-border bg-background"
      style={{ paddingTop: "env(safe-area-inset-top)", viewTransitionName: "site-header" }}
    >
      <div className="mx-auto flex h-14 w-full max-w-6xl flex-nowrap items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
        <Link
          href="/"
          prefetch
          title={siteName}
          transitionTypes={["nav-back"]}
          className="inline-flex min-w-0 items-center gap-2 font-semibold tracking-tight"
        >
          {logoMediaId ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/media/${logoMediaId}`} alt="" className="h-8 w-8 shrink-0 rounded-xl object-cover" />
          ) : (
            <span className="accent-gradient inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-primary-foreground">
              EK
            </span>
          )}
          <span className="truncate text-[15px] leading-none sm:text-base">{label}</span>
        </Link>
        <SiteMenu user={user} />
      </div>
    </header>
  );
}
