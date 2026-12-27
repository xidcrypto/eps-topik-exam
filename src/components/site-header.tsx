import Link from "next/link";
import { logoutAction } from "@/server/actions/auth";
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
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-semibold tracking-tight">
          {logoMediaId ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/media/${logoMediaId}`} alt="" className="h-9 w-9 rounded-xl object-cover" />
          ) : (
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground">
              EK
            </span>
          )}
          <span className="text-base sm:text-lg">{siteName}</span>
        </Link>
        <nav aria-label="Navigasi utama" className="flex flex-wrap items-center gap-2 text-sm">
          {user ? (
            <>
              <Link
                className={buttonClassName({ variant: "ghost", size: "sm" })}
                href={user.role === "admin" ? "/admin" : "/dashboard"}
              >
                Dasbor
              </Link>
              {user.role === "member" || user.role === "admin" ? (
                <>
                  <Link className={buttonClassName({ variant: "ghost", size: "sm" })} href="/practice">
                    Latihan
                  </Link>
                  <Link className={buttonClassName({ variant: "ghost", size: "sm" })} href="/history">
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
          ) : (
            <>
              <Link className={buttonClassName({ variant: "ghost", size: "sm" })} href="/login">
                Masuk
              </Link>
              <Link className={buttonClassName({ variant: "primary", size: "sm" })} href="/register">
                Daftar
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
