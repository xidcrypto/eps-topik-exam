import Link from "next/link";
import { logoutAction } from "@/server/actions/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonClassName } from "@/components/ui/button";
import type { SessionUser } from "@/server/auth/service";

export function SiteHeader({
  user,
  siteName = "Latihan EPS-TOPIK",
  logoMediaId = null,
}: {
  user: SessionUser | null;
  siteName?: string;
  logoMediaId?: string | null;
}) {
  return (
    <header
      className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70"
      style={{ viewTransitionName: "site-header" }}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" prefetch transitionTypes={["nav-back"]} className="inline-flex min-h-11 items-center gap-2.5 font-semibold tracking-tight">
          {logoMediaId ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/media/${logoMediaId}`} alt="" className="h-9 w-9 rounded-xl object-cover shadow-[var(--shadow-xs)]" />
          ) : (
            <span className="accent-gradient inline-flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-primary-foreground shadow-[var(--shadow-xs)]">
              EK
            </span>
          )}
          <span className="max-w-[12rem] truncate text-base sm:max-w-none sm:text-lg">{siteName}</span>
        </Link>
        <nav aria-label="Navigasi utama" className="flex flex-wrap items-center gap-1.5 text-sm sm:gap-2">
          <ThemeToggle />
          {!user ? (
            <>
              <Link prefetch className={buttonClassName({ variant: "ghost", size: "sm", className: "hidden sm:inline-flex" })} href="/#fitur">
                Fitur
              </Link>
              <Link prefetch className={buttonClassName({ variant: "ghost", size: "sm", className: "hidden md:inline-flex" })} href="/#cara-kerja">
                Cara kerja
              </Link>
              <Link prefetch className={buttonClassName({ variant: "ghost", size: "sm" })} href="/login">
                Masuk
              </Link>
              <Link prefetch className={buttonClassName({ variant: "primary", size: "sm" })} href="/register">
                Daftar
              </Link>
            </>
          ) : (
            <>
              <Link
                prefetch
                transitionTypes={["nav-forward"]}
                className={buttonClassName({ variant: "ghost", size: "sm" })}
                href={user.role === "admin" ? "/admin" : "/dashboard"}
              >
                Dasbor
              </Link>
              {user.role === "member" || user.role === "admin" ? (
                <>
                  <Link prefetch transitionTypes={["nav-forward"]} className={buttonClassName({ variant: "ghost", size: "sm" })} href="/practice">
                    Latihan
                  </Link>
                  <Link prefetch transitionTypes={["nav-forward"]} className={buttonClassName({ variant: "ghost", size: "sm" })} href="/history">
                    Riwayat
                  </Link>
                </>
              ) : null}
              <form action={logoutAction}>
                <button type="submit" className={buttonClassName({ variant: "outline", size: "sm" })}>
                  Keluar
                </button>
              </form>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
