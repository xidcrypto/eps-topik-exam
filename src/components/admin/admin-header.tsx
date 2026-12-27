"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronRight, LogOut, Menu, Search, UserRound } from "lucide-react";
import { adminBreadcrumbs, type AdminNotice } from "@/lib/admin-nav";
import { logoutAction } from "@/server/actions/auth";
import { buttonClassName } from "@/components/ui/button";

export function AdminHeader({
  pathname,
  userName,
  userEmail,
  notices,
  onOpenMenu,
}: {
  pathname: string;
  userName: string;
  userEmail: string;
  notices: AdminNotice[];
  onOpenMenu: () => void;
}) {
  const crumbs = adminBreadcrumbs(pathname);
  const [open, setOpen] = useState<"alerts" | "profile" | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  const attention = notices.filter((item) => item.id === "pending" || item.id === "live" || item.id === "audio").length;

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <header
      ref={rootRef}
      className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur"
      style={{ viewTransitionName: "admin-header" }}
    >
      <div className="flex min-h-16 items-center gap-2 px-3 sm:gap-3 sm:px-5">
        <button
          type="button"
          className={buttonClassName({ variant: "outline", size: "icon", className: "lg:hidden" })}
          aria-label="Buka menu"
          onClick={onOpenMenu}
        >
          <Menu className="h-4 w-4" aria-hidden />
        </button>

        <nav aria-label="Jejak navigasi" className="min-w-0 flex-1">
          <ol className="flex items-center gap-1 overflow-hidden text-sm">
            {crumbs.map((crumb, index) => {
              const last = index === crumbs.length - 1;
              return (
                <li key={crumb.href} className="flex min-w-0 items-center gap-1">
                  {index > 0 ? <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden /> : null}
                  {last ? (
                    <span className="truncate font-semibold" aria-current="page">{crumb.label}</span>
                  ) : (
                    <Link href={crumb.href} className="truncate text-muted-foreground hover:text-foreground">
                      {crumb.label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        <button
          type="button"
          className={buttonClassName({ variant: "outline", size: "sm", className: "hidden sm:inline-flex" })}
          onClick={() => window.dispatchEvent(new Event("eps-command-palette"))}
        >
          <Search className="h-4 w-4" aria-hidden />
          Cari
          <kbd className="rounded border border-border bg-muted px-1.5 text-[10px] font-semibold">Ctrl K</kbd>
        </button>
        <button
          type="button"
          className={buttonClassName({ variant: "ghost", size: "icon", className: "sm:hidden" })}
          aria-label="Buka palet perintah"
          onClick={() => window.dispatchEvent(new Event("eps-command-palette"))}
        >
          <Search className="h-4 w-4" aria-hidden />
        </button>

        <div className="relative">
          <button
            type="button"
            className={buttonClassName({ variant: "ghost", size: "icon" })}
            aria-label={attention ? `Notifikasi, ${attention} perlu perhatian` : "Notifikasi"}
            aria-expanded={open === "alerts"}
            onClick={() => setOpen((current) => (current === "alerts" ? null : "alerts"))}
          >
            <Bell className="h-4 w-4" aria-hidden />
            {attention > 0 ? (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive" aria-hidden />
            ) : null}
          </button>
          {open === "alerts" ? (
            <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-border bg-card p-2 shadow-[var(--shadow-lift)]">
              <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Notifikasi</p>
              {notices.length === 0 ? (
                <p className="px-2 py-4 text-sm text-muted-foreground">Tidak ada yang perlu diperhatikan.</p>
              ) : (
                <ul className="max-h-80 space-y-1 overflow-y-auto">
                  {notices.map((notice) => (
                    <li key={notice.id}>
                      <Link
                        href={notice.href}
                        className="block rounded-lg px-2 py-2 hover:bg-muted"
                        onClick={() => setOpen(null)}
                      >
                        <span className="block text-sm font-medium">{notice.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">{notice.detail}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </div>

        <div className="relative">
          <button
            type="button"
            className={buttonClassName({ variant: "outline", size: "sm", className: "max-w-[11rem]" })}
            aria-label="Menu profil"
            aria-expanded={open === "profile"}
            onClick={() => setOpen((current) => (current === "profile" ? null : "profile"))}
          >
            <UserRound className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">{userName}</span>
          </button>
          {open === "profile" ? (
            <div className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-border bg-card p-2 shadow-[var(--shadow-lift)]">
              <p className="px-2 py-1 text-sm font-semibold">{userName}</p>
              <p className="truncate px-2 pb-2 text-xs text-muted-foreground">{userEmail}</p>
              <Link href="/admin/settings" className="block rounded-lg px-2 py-2 text-sm hover:bg-muted" onClick={() => setOpen(null)}>
                Pengaturan
              </Link>
              <form action={logoutAction}>
                <button type="submit" className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-muted">
                  <LogOut className="h-4 w-4" aria-hidden />
                  Keluar
                </button>
              </form>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
